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
    createBurnInstruction,
} from "@solana/spl-token";

/**
 * 脚本：销毁代币 (Burn Tokens)
 * 
 * 逻辑简述：
 * 这个脚本展示了如何“销毁”代币，即从流通中永久移除。
 * 
 * 主要步骤：
 * 1. 准备环境。
 * 2. 准备持有代币的账户 (Token Account)。
 * 3. 销毁 (Burn)：调用 `createBurnInstruction`。
 * 
 * 注意事项：
 * - 销毁操作是不可逆的。
 * - 销毁代币会减少 Mint 的总供应量 (Supply)。
 * - 不需要 Mint Authority，只要是代币持有者 (Token Account Owner) 就可以销毁自己账户里的代币。
 * - 场景：通缩机制、燃烧销毁、从 Wrapped Token 赎回原链资产等。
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

    // 创建 ATA 并铸造代币 (以便我们有代币可以销毁)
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
    console.log("已铸造 1000 个代币用于测试销毁");

    // 4. 销毁代币 (Burn)
    console.log("正在销毁代币...");
    const amountToBurn = 500 * 10 ** 6; // 销毁 500 个代币
    
    const burnInstruction = createBurnInstruction(
        tokenAccount, // token account
        mint, // mint
        payer.publicKey, // owner
        amountToBurn // amount
    );

    const transaction = new Transaction().add(burnInstruction);

    const signature = await sendAndConfirmTransaction(connection, transaction, [payer]);
    
    console.log(`Tokens Burned! Check out your TX here: https://explorer.solana.com/tx/${signature}?cluster=custom&customUrl=http%3A%2F%2Flocalhost%3A8899`);
})();
