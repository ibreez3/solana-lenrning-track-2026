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
    createCloseAccountInstruction,
    createBurnInstruction,
} from "@solana/spl-token";

/**
 * 脚本：关闭账户 (Close Account)
 * 
 * 逻辑简述：
 * 这个脚本展示了如何安全地关闭一个 Token 账户。
 * 关闭账户的主要目的是回收存储在账户中的 SOL 租金 (Rent)。
 * 
 * 主要步骤：
 * 1. 准备环境 (Mint, Payer, Token Account)。
 * 2. 清空余额：**关键前提**。SPL Token 协议规定，只有余额为 0 的账户才能被关闭。
 *    - 本示例演示了先使用 `burn` 指令销毁所有代币。
 *    - 或者也可以使用 `transfer` 将代币转走。
 * 3. 关闭账户：调用 `createCloseAccountInstruction`。
 *    - 将被关闭账户中的 SOL 余额转账给指定接收者 (通常是 Payer)。
 * 
 * 注意事项：
 * - 这是一个回收 SOL 的好习惯，特别是在产生大量临时账户的应用中。
 * - 如果尝试关闭一个余额不为 0 的账户，交易会失败。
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
    // 获取关联代币账户地址
    const tokenAccount = await getAssociatedTokenAddress(
        mint,
        payer.publicKey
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

    // 4. 关闭账户前的准备：清空余额
    // 只有余额为 0 的代币账户才能被关闭。我们需要先销毁或转移所有代币。
    console.log("正在清空代币账户余额以准备关闭...");
    const burnIx = createBurnInstruction(
        tokenAccount,
        mint,
        payer.publicKey,
        1000 * 10 ** 6 // 销毁所有代币
    );
    
    const burnTx = new Transaction().add(burnIx);
    await sendAndConfirmTransaction(connection, burnTx, [payer]);
    console.log("账户余额已清零");

    // 5. 关闭账户 (Close Account)
    console.log("正在关闭代币账户...");
    // 这里的逻辑是：关闭 tokenAccount，将租金退还给 payer，操作授权方是 payer
    const closeAccountInstruction = createCloseAccountInstruction(
        tokenAccount, // account to close
        payer.publicKey, // destination for rent lamports
        payer.publicKey, // authority
    );

    const transaction = new Transaction().add(closeAccountInstruction);

    const signature = await sendAndConfirmTransaction(connection, transaction, [payer]);
    
    console.log(`Token account closed! Check out your TX here: https://explorer.solana.com/tx/${signature}?cluster=custom&customUrl=http%3A%2F%2Flocalhost%3A8899`);
})();
