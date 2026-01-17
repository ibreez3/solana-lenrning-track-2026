import {
    Connection,
    Keypair,
    LAMPORTS_PER_SOL,
    Transaction,
    sendAndConfirmTransaction,
    PublicKey,
} from "@solana/web3.js";
import {
    createMint,
    getAssociatedTokenAddress,
    createAssociatedTokenAccountIdempotentInstruction,
    createSetAuthorityInstruction,
    AuthorityType,
} from "@solana/spl-token";

/**
 * 脚本：设置权限 (Set Authority)
 * 
 * 逻辑简述：
 * 这个脚本展示了如何更改 SPL Token 账户或 Mint 账户的权限 (Owner/Authority)。
 * 
 * 权限类型 (AuthorityType)：
 * 1. AccountOwner: 代币账户的所有者。拥有者可以转账、销毁代币、关闭账户。
 * 2. MintTokens: 铸币权限。只有拥有者可以增发代币。
 * 3. FreezeAccount: 冻结权限。只有拥有者可以冻结/解冻代币账户。
 * 4. CloseAccount: 关闭账户权限 (较少用到，通常与 Owner 一致)。
 * 
 * 场景：
 * - 转移所有权：将 Mint 的控制权移交给 DAO 或多签钱包。
 * - 放弃权限 (Renounce)：将权限设置为 `null`，实现代币总量的固定 (放弃 Mint 权限) 或不可冻结 (放弃 Freeze 权限)。
 * - 密钥轮换：更改管理密钥。
 * 
 * 注意事项：
 * - 权限转移是单向的。一旦转移，旧的 Authority 就失去了控制权。
 */
(async () => {
    const connection = new Connection("http://localhost:8899", "confirmed");

    // 1. 创建支付账户 (Payer) 并空投 SOL
    const payer = Keypair.generate();
    console.log("正在给 payer 账户空投 SOL...");
    const airdropSignature = await connection.requestAirdrop(
        payer.publicKey,
        1 * LAMPORTS_PER_SOL
    );
    
    const latestBlockHash = await connection.getLatestBlockhash();
    await connection.confirmTransaction({
        blockhash: latestBlockHash.blockhash,
        lastValidBlockHeight: latestBlockHash.lastValidBlockHeight,
        signature: airdropSignature,
    });
    console.log("payer 账户已成功空投 SOL");

    // 2. 创建 Mint 账户
    // 我们初始将 Mint Authority 和 Freeze Authority 都设置为 payer
    console.log("正在创建 Mint...");
    const mint = await createMint(
        connection,
        payer,
        payer.publicKey, // mint authority
        payer.publicKey, // freeze authority
        6 // decimals
    );
    console.log("Mint Address:", mint.toBase58());

    // 3. 准备一个代币账户
    const tokenAccount = await getAssociatedTokenAddress(
        mint,
        payer.publicKey,
    );
    // 创建 ATA
    const createAtaIx = createAssociatedTokenAccountIdempotentInstruction(
        payer.publicKey,
        tokenAccount,
        payer.publicKey,
        mint
    );
    
    const setupTx = new Transaction().add(createAtaIx);
    await sendAndConfirmTransaction(connection, setupTx, [payer]);
    console.log("Token Account Created:", tokenAccount.toBase58());

    // 4. 创建一个新的授权账户 (New Authority)
    const newAuthority = Keypair.generate();
    console.log("New Authority Address:", newAuthority.publicKey.toBase58());

    // 5. 更改权限指令演示

    // 5.1 更改代币账户的所有者 (AccountOwner)
    // 将 tokenAccount 的所有权转移给 newAuthority
    console.log("正在转移代币账户所有权...");
    const changeTokenAuthorityInstruction = createSetAuthorityInstruction(
        tokenAccount, // account to update
        payer.publicKey, // current authority
        AuthorityType.AccountOwner, // authority type
        newAuthority.publicKey // new authority
    );

    // 5.2 更改 Mint 的冻结权限 (FreezeAccount)
    // 将 mint 的冻结权限转移给 newAuthority
    console.log("正在转移 Mint 冻结权限...");
    const changeMintFreezeAuthorityInstruction = createSetAuthorityInstruction(
        mint, // account (Mint)
        payer.publicKey, // current authority
        AuthorityType.FreezeAccount, // authority type
        newAuthority.publicKey // new authority
    );

    // 5.3 更改 Mint 的铸造权限 (MintTokens)
    // 将 mint 的铸造权限转移给 newAuthority
    console.log("正在转移 Mint 铸造权限...");
    const changeMintAuthorityInstruction = createSetAuthorityInstruction(
        mint, // account (Mint)
        payer.publicKey, // current authority
        AuthorityType.MintTokens, // authority type
        newAuthority.publicKey // new authority
    );

    // 6. 发送交易
    const transaction = new Transaction().add(
        changeTokenAuthorityInstruction,
        changeMintFreezeAuthorityInstruction,
        changeMintAuthorityInstruction
    );

    const signature = await sendAndConfirmTransaction(connection, transaction, [payer]);
    
    console.log(`Token and Mint authority changed! Check out your TX here: https://explorer.solana.com/tx/${signature}?cluster=custom&customUrl=http%3A%2F%2Flocalhost%3A8899`);
    console.log("权限转移完成！Payer 现在已经失去了对这些账户的控制权。");

})();
