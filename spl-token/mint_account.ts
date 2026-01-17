import { 
    Keypair, 
    Connection,
    SystemProgram, 
    Transaction, 
    sendAndConfirmTransaction, 
    LAMPORTS_PER_SOL 
} from "@solana/web3.js";
import { 
    createInitializeMintInstruction, 
    MINT_SIZE, 
    getMinimumBalanceForRentExemptMint, 
    TOKEN_PROGRAM_ID 
} from "@solana/spl-token";

/**
 * 脚本：手动创建 Mint 账户 (create_mint_manual)
 * 
 * 逻辑简述：
 * 这个脚本展示了 SPL Token Mint 账户的底层创建过程，不依赖 `createMint` 辅助函数。
 * 它可以帮助你理解 Solana 账户模型：
 * 1. 分配空间：使用 SystemProgram 创建一个指定大小 (MINT_SIZE) 的账户。
 * 2. 分配所有权：将该账户的所有者 (Owner) 指定为 Token Program。
 * 3. 初始化数据：调用 Token Program 的指令来初始化 Mint 数据结构。
 * 
 * 主要步骤：
 * 1. 计算创建 Mint 账户所需的最小租金 (Rent Exemption)。
 * 2. 构建 SystemProgram.createAccount 指令。
 * 3. 构建 createInitializeMintInstruction 指令。
 * 4. 将两个指令打包进同一个 Transaction (原子性)。
 * 
 * 注意事项：
 * - 顺序很重要：必须先创建账户，再初始化。
 * - 签名：需要 Payer (付钱) 和 Mint Keypair (证明拥有该地址) 的签名。
 * - MINT_SIZE：这是固定的 (82 bytes)。
 */
(async () => {
    // 1. 连接到 Solana 网络
    const connection = new Connection("http://127.0.0.1:8899", "confirmed");

    // 2. 创建并资助 Payer 账户 (Payer)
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
    console.log(`Payer 账户空投成功: ${payer.publicKey.toBase58()}`);

    // 3. 生成 Mint 账户的 Keypair
    const mint = Keypair.generate();
    console.log(`生成的 Mint 地址: ${mint.publicKey.toBase58()}`);

    // 4. 计算创建 Mint 账户所需的租金
    const mintRent = await getMinimumBalanceForRentExemptMint(connection);

    // 5. 构建创建账户的指令 (SystemProgram.createAccount)
    const createAccountInstruction = SystemProgram.createAccount({
        fromPubkey: payer.publicKey,      // 谁付钱 (租金)
        newAccountPubkey: mint.publicKey, // 新账户的地址
        lamports: mintRent,               // 转入多少 SOL (租金豁免金额)
        space: MINT_SIZE,                 // 账户需要多大空间 (Mint 账户大小固定)
        programId: TOKEN_PROGRAM_ID,      // 这个账户归谁管 (Token Program)
    });

    // 6. 构建初始化 Mint 的指令 (createInitializeMintInstruction)
    const initializeMintInstruction = createInitializeMintInstruction(
        mint.publicKey,   // Mint 账户地址
        6,                // decimals: 精度 (6 表示小数点后6位)
        payer.publicKey,  // mintAuthority: 谁有权铸造代币
        null,             // freezeAuthority: 谁有权冻结账户 (null 表示没人能冻结)
        TOKEN_PROGRAM_ID  // Token Program ID
    );

    // 7. 将指令添加到交易中
    const transaction = new Transaction().add(
        createAccountInstruction, 
        initializeMintInstruction
    );

    // 8. 发送并确认交易
    console.log("正在发送交易...");
    const signature = await sendAndConfirmTransaction(
        connection, 
        transaction, 
        [payer, mint] // 签名者列表
    );

    console.log(`Mint 账户创建成功!`);
    console.log(`交易签名: ${signature}`);
    console.log(`查看交易: https://explorer.solana.com/tx/${signature}?cluster=custom&customUrl=http%3A%2F%2F127.0.0.1%3A8899`);
})();
