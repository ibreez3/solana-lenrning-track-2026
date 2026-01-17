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
    createFreezeAccountInstruction,
    createThawAccountInstruction,
} from "@solana/spl-token";

/**
 * 脚本：冻结与解冻账户 (Freeze & Thaw Account)
 * 
 * 逻辑简述：
 * 这个脚本展示了 SPL Token 的合规/管理功能：冻结和解冻。
 * 
 * 核心前提：
 * - Mint 账户在创建时必须设置 `freezeAuthority`。
 * - 只有拥有 Freeze Authority 的账户才能执行冻结/解冻操作。
 * 
 * 功能：
 * - 冻结 (Freeze)：账户被冻结后，无法进行任何转账、铸造、销毁操作。余额被锁定。
 * - 解冻 (Thaw)：恢复账户的正常功能。
 * 
 * 场景：
 * - 监管合规 (黑名单)。
 * - 资产保护 (当检测到异常活动时)。
 * - 游戏或应用逻辑 (例如质押锁定)。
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
    // 关键点：为了能够冻结账户，我们必须设置 freezeAuthority
    console.log("正在创建 Mint...");
    const mint = await createMint(
        connection,
        payer,
        payer.publicKey, // mint authority
        payer.publicKey, // freeze authority (必须设置！)
        6 // decimals
    );
    console.log("Mint Address:", mint.toBase58());

    // 3. 准备代币账户 (Token Account)
    // 我们创建一个新的目标账户来演示冻结
    const destination = Keypair.generate();
    const tokenAccount = await getAssociatedTokenAddress(
        mint,
        destination.publicKey,
    );
    console.log("Destination Token Account:", tokenAccount.toBase58());

    // 创建 ATA 并铸造代币 (确保账户存在且有余额)
    const createAtaIx = createAssociatedTokenAccountIdempotentInstruction(
        payer.publicKey, // payer
        tokenAccount, // associated token account address
        destination.publicKey, // owner
        mint // mint
    );

    const mintToIx = createMintToInstruction(
        mint,
        tokenAccount,
        payer.publicKey,
        1000 * 10 ** 6 // 铸造 1000 个代币
    );

    const setupTx = new Transaction().add(createAtaIx, mintToIx);
    await sendAndConfirmTransaction(connection, setupTx, [payer]);
    console.log("已创建目标账户并铸造了 1000 个代币");

    // 4. 冻结账户 (Freeze)
    console.log("正在冻结代币账户...");
    
    const freezeInstruction = createFreezeAccountInstruction(
        tokenAccount, // account to freeze
        mint, // mint
        payer.publicKey // freeze authority
    );

    const freezeTx = new Transaction().add(freezeInstruction);
    const freezeSig = await sendAndConfirmTransaction(connection, freezeTx, [payer]);
    
    console.log(`代币账户已冻结! 查看交易详情: https://explorer.solana.com/tx/${freezeSig}?cluster=custom&customUrl=http%3A%2F%2Flocalhost%3A8899`);

    // 在冻结状态下，尝试转账将会失败 (这里我们不演示失败的情况，直接进行解冻)

    // 5. 解冻账户 (Thaw / Unfreeze)
    console.log("正在解冻代币账户...");
    
    const thawInstruction = createThawAccountInstruction(
        tokenAccount, // account to thaw
        mint, // mint
        payer.publicKey // freeze authority
    );

    const thawTx = new Transaction().add(thawInstruction);
    const thawSig = await sendAndConfirmTransaction(connection, thawTx, [payer]);
    
    console.log(`代币账户已解冻! 查看交易详情: https://explorer.solana.com/tx/${thawSig}?cluster=custom&customUrl=http%3A%2F%2Flocalhost%3A8899`);

})();
