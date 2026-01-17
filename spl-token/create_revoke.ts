import {
    Connection,
    Keypair,
    LAMPORTS_PER_SOL,
    Transaction,
    sendAndConfirmTransaction,
} from "@solana/web3.js";
import {
    createMint,
    getAssociatedTokenAddress,
    createAssociatedTokenAccountIdempotentInstruction,
    createMintToInstruction,
    createApproveInstruction,
    createRevokeInstruction,
} from "@solana/spl-token";

/**
 * 脚本：委托与撤销 (Approve Delegate & Revoke)
 * 
 * 逻辑简述：
 * 这个脚本展示了 SPL Token 的委托 (Delegate) 机制。
 * 允许代币账户所有者“批准”第三方 (Delegate) 花费指定数量的代币。
 * 这在 DeFi 协议中非常常见（例如，授权给 DEX 合约进行交易）。
 * 
 * 主要步骤：
 * 1. 准备环境 (Mint, Payer, Token Account)。
 * 2. 批准 (Approve)：使用 `createApproveInstruction` 授权给一个新的 Keypair (模拟第三方应用)。
 * 3. 撤销 (Revoke)：使用 `createRevokeInstruction` 取消之前的授权。
 * 
 * 注意事项：
 * - 委托是存在风险的：如果授权给恶意合约，代币可能被盗。
 * - 授权金额 (Amount)：可以指定最大可花费数量。
 * - 撤销：随时可以撤销授权，保护资产安全。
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
    console.log("正在创建 Mint...");
    const mint = await createMint(
        connection,
        payer,
        payer.publicKey, // mint authority
        null, // freeze authority
        6 // decimals
    );
    console.log("Mint Address:", mint.toBase58());

    // 3. 准备代币账户 (Token Account)
    const tokenAccount = await getAssociatedTokenAddress(
        mint,
        payer.publicKey,
    );
    console.log("Token Account:", tokenAccount.toBase58());

    // 创建 ATA 并铸造代币
    const createAtaIx = createAssociatedTokenAccountIdempotentInstruction(
        payer.publicKey,
        tokenAccount,
        payer.publicKey,
        mint
    );

    const mintToIx = createMintToInstruction(
        mint,
        tokenAccount,
        payer.publicKey,
        1000 * 10 ** 6 // 铸造 1000 个代币
    );

    const setupTx = new Transaction().add(createAtaIx, mintToIx);
    await sendAndConfirmTransaction(connection, setupTx, [payer]);
    console.log("已铸造 1000 个代币");

    // 4. 批准 (Approve) 委托
    // 创建一个委托账户 (Delegate)
    const delegate = Keypair.generate();
    console.log("Delegate Address:", delegate.publicKey.toBase58());

    console.log("正在批准委托...");
    const approveAmount = 500 * 10 ** 6; // 批准 500 个代币

    const approveInstruction = createApproveInstruction(
        tokenAccount, // account to delegate
        delegate.publicKey, // delegate
        payer.publicKey, // owner of token account
        approveAmount // amount
    );

    const approveTx = new Transaction().add(approveInstruction);
    const approveSig = await sendAndConfirmTransaction(connection, approveTx, [payer]);
    
    console.log(`Token delegation approved! Check out your TX here: https://explorer.solana.com/tx/${approveSig}?cluster=custom&customUrl=http%3A%2F%2Flocalhost%3A8899`);

    // 5. 撤销 (Revoke) 委托
    // 假设我们现在想要取消这个委托
    console.log("正在撤销委托...");
    
    const revokeInstruction = createRevokeInstruction(
        tokenAccount, // account to revoke delegation from
        payer.publicKey, // owner of token account
    );

    const revokeTx = new Transaction().add(revokeInstruction);
    const revokeSig = await sendAndConfirmTransaction(connection, revokeTx, [payer]);
    
    console.log(`Token delegation revoked! Check out your TX here: https://explorer.solana.com/tx/${revokeSig}?cluster=custom&customUrl=http%3A%2F%2Flocalhost%3A8899`);

})();
