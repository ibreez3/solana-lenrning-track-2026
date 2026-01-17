import {
    Connection,
    Keypair,
    LAMPORTS_PER_SOL,
    PublicKey,
    SystemProgram,
    Transaction,
    TransactionInstruction,
    sendAndConfirmTransaction,
} from "@solana/web3.js";
import {
    createMint,
    getAssociatedTokenAddress,
    createAssociatedTokenAccountIdempotentInstruction,
    createMintToInstruction,
    TOKEN_PROGRAM_ID,
} from "@solana/spl-token";

/**
 * 脚本：铸造代币到账户 (Mint Tokens to Account)
 * 
 * 逻辑简述：
 * 这个脚本展示了如何将新代币“印刷”出来并发送给某个用户。
 * 只有拥有 Mint Authority (铸造权限) 的账户才能执行此操作。
 * 
 * 主要步骤：
 * 1. 创建 Mint。
 * 2. 获取目标用户的关联代币账户 (ATA) 地址。
 * 3. 确保该 ATA 已经创建 (createAssociatedTokenAccountIdempotentInstruction)。
 * 4. 铸造代币 (createMintToInstruction)：增加代币的总供应量，并增加目标 ATA 的余额。
 * 
 * 关键点：
 * - 铸造是代币进入流通的唯一方式。
 * - `createAssociatedTokenAccountIdempotentInstruction` 是一个很好的实践，如果账户已存在它不会报错，如果不存在它会创建。
 * - 只有 Mint Authority 可以签名 `mintTo` 指令。
 */
(async () => {
    const connection = new Connection("http://localhost:8899", "confirmed");
    
    // 创建一个支付账户
    const payer = Keypair.generate();
    
    // 为了能够支付，我们需要给这个新账户充值一些 SOL (Airdrop)
    console.log("正在给 payer 账户空投 SOL...");
    const airdropSignature = await connection.requestAirdrop(
        payer.publicKey,
        1 * LAMPORTS_PER_SOL // 空投 1 SOL
    );
    
    // 这里需要确认下 空投是否完成了
    console.log("正在确认 airdrop 交易...");
    const latestBlockHash = await connection.getLatestBlockhash();
    await connection.confirmTransaction({
        blockhash: latestBlockHash.blockhash,
        lastValidBlockHeight: latestBlockHash.lastValidBlockHeight,
        signature: airdropSignature,
    });
    console.log("payer 账户已成功空投 SOL");

    // 创建 Mint
    console.log("正在创建 Mint...");
    const mint = await createMint(
        connection,
        payer,
        payer.publicKey, // mint authority
        null, // freeze authority
        6 // decimals
    );
    console.log("Mint Address:", mint.toBase58());

    const destination = Keypair.generate();
    
    // 获取关联代币账户地址
    const tokenAccount = await getAssociatedTokenAddress(
        mint,
        destination.publicKey,
    );
    console.log("Destination ATA:", tokenAccount.toBase58());

    // Create ATA creation instruction
    const createAtaInstruction = createAssociatedTokenAccountIdempotentInstruction(
        payer.publicKey, // payer
        tokenAccount, // associated token account address
        destination.publicKey, // owner
        mint, // mint
    );

    // Mint tokens to ATA 
    const mintToInstruction = createMintToInstruction(
        mint, // mint
        tokenAccount, // destination
        payer.publicKey, // mint authority
        1_000 * 10 ** 6, // amount of tokens
    );

    const transaction = new Transaction().add(
        createAtaInstruction,
        mintToInstruction,
    );

    const signature = await sendAndConfirmTransaction(connection, transaction, [payer]);
    console.log(`Token accounts created and tokens minted! Check out your TX here: https://explorer.solana.com/tx/${signature}?cluster=custom&customUrl=http%3A%2F%2Flocalhost%3A8899`);

})();
