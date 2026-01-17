import {
    Connection,
    Keypair,
    LAMPORTS_PER_SOL,
    SystemProgram,
    Transaction,
    sendAndConfirmTransaction,
} from "@solana/web3.js";
import {
    createMint,
    getAssociatedTokenAddress,
    createAssociatedTokenAccountIdempotentInstruction,
    createMintToInstruction,
    createTransferInstruction,
} from "@solana/spl-token";

/**
 * 脚本：代币转账 (Transfer Tokens)
 * 
 * 逻辑简述：
 * 这个脚本展示了最核心的代币功能：将代币从一个账户转移到另一个账户。
 * 
 * 主要步骤：
 * 1. 准备环境 (Mint, Payer)。
 * 2. 准备源账户 (Source)：确保发送方有足够的代币 (Minting)。
 * 3. 准备目标账户 (Destination)：计算接收方的 ATA 地址。
 * 4. 构建交易：
 *    - (可选) 如果接收方 ATA 不存在，添加创建 ATA 的指令。
 *    - 添加 transfer 指令：从源账户扣除代币，增加到目标账户。
 * 
 * 注意事项：
 * - 只有源代币账户的所有者 (Owner) 才能签署转账交易。
 * - 转账金额的单位是“最小单位” (Base Units)。如果 Decimals=6，转账 1 个代币需要填入 1,000,000。
 * - 目标账户必须是同一种 Mint 的代币账户。
 */
(async () => {
    // 1. 连接到本地集群
    const connection = new Connection("http://localhost:8899", "confirmed");

    // 2. 创建支付账户 (Payer) 并空投 SOL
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

    // 3. 创建 Mint 账户
    console.log("正在创建 Mint...");
    const mint = await createMint(
        connection,
        payer,
        payer.publicKey, // mint authority
        null, // freeze authority
        6 // decimals
    );
    console.log("Mint Address:", mint.toBase58());

    // 4. 准备源账户 (Source Account)
    // 我们使用 payer 作为源账户的所有者
    const sourceAccount = await getAssociatedTokenAddress(
        mint,
        payer.publicKey
    );
    console.log("Source Account (Payer's ATA):", sourceAccount.toBase58());

    // 创建源账户并铸造代币给它 (以便我们有代币可以转移)
    const createSourceAccountIx = createAssociatedTokenAccountIdempotentInstruction(
        payer.publicKey,
        sourceAccount,
        payer.publicKey,
        mint
    );
    
    const mintToSourceIx = createMintToInstruction(
        mint,
        sourceAccount,
        payer.publicKey,
        1000 * 10 ** 6 // 铸造 1000 个代币
    );

    const setupSourceTx = new Transaction().add(createSourceAccountIx, mintToSourceIx);
    await sendAndConfirmTransaction(connection, setupSourceTx, [payer]);
    console.log("源账户已创建并铸造了 1000 个代币");

    // 5. 准备目标账户 (Destination Account)
    const destination = Keypair.generate();
    const destinationAccount = await getAssociatedTokenAddress(
        mint,
        destination.publicKey
    );
    console.log("Destination Account:", destinationAccount.toBase58());

    // 6. 构建转移交易
    // 这包括：创建目标关联账户 (如果不存在) 和 转移代币
    const createDestAccountIx = createAssociatedTokenAccountIdempotentInstruction(
        payer.publicKey,
        destinationAccount,
        destination.publicKey,
        mint
    );

    const transferIx = createTransferInstruction(
        sourceAccount, // source
        destinationAccount, // destination
        payer.publicKey, // owner of source
        100 * 10 ** 6 // transfer 100 tokens
    );

    const transferTx = new Transaction().add(createDestAccountIx, transferIx);

    // 7. 发送并确认交易
    console.log("正在执行转移...");
    const signature = await sendAndConfirmTransaction(connection, transferTx, [payer]);
    
    console.log(`转移成功! 查看交易详情: https://explorer.solana.com/tx/${signature}?cluster=custom&customUrl=http%3A%2F%2Flocalhost%3A8899`);
})();
