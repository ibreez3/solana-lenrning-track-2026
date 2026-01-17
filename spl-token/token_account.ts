import { 
    Keypair, 
    Connection,
    sendAndConfirmTransaction, 
    SystemProgram, 
    Transaction, 
    LAMPORTS_PER_SOL  
} from "@solana/web3.js";

import { 
    ACCOUNT_SIZE, 
    createInitializeAccount3Instruction, 
    getMinimumBalanceForRentExemptAccount,
    TOKEN_PROGRAM_ID,
    createMint
} from "@solana/spl-token";

/**
 * 脚本：手动创建 Token 账户 (create_token_account)
 * 
 * 逻辑简述：
 * 这个脚本展示了如何手动创建一个 Token 账户。
 * 注意：这不是创建 "关联代币账户" (ATA)，而是一个随机生成的普通 Token 账户。
 * 
 * 区别：
 * - 关联代币账户 (ATA)：地址由 (Wallet Address, Mint Address) 推导得出，确定性唯一。推荐使用。
 * - 普通 Token 账户：地址是随机生成的 Keypair。需要用户自己记录地址，管理起来较麻烦。
 * 
 * 主要步骤：
 * 1. 创建 Mint。
 * 2. 生成一个新的 Keypair 作为 Token 账户地址。
 * 3. 计算账户租金。
 * 4. 创建账户 (SystemProgram.createAccount)。
 * 5. 初始化账户 (createInitializeAccount3Instruction)。
 * 
 * 场景：
 * 只有在需要多个独立的 Token 账户来管理同一种代币，或者需要特定的复杂逻辑时才使用这种方式。
 * 99% 的情况下，你应该使用 ATA (getAssociatedTokenAddress)。
 */
(
    async () => {
        // 建立与 Solana 的网络连接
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
        
       // 1. 创建 Mint 账户 (Token 账户必须归属于某个 Mint)
       // 在初始化 Token 账户之前，必须先有一个 Mint 地址
       console.log("正在创建一个 Mint...");
       const mint = await createMint(
           connection,
           payer,
           payer.publicKey,
           null,
           6
       );
       console.log(`Mint 创建成功: ${mint.toBase58()}`);

       // 2. 创建 Token 账户 Keypair
       const tokenAccount = Keypair.generate();

       // 3. 计算租金
       const rent = await getMinimumBalanceForRentExemptAccount(connection);

       // 4. 构建创建账户指令
       const createAccountInstruction = SystemProgram.createAccount({
        fromPubkey: payer.publicKey, // 谁付钱
        newAccountPubkey: tokenAccount.publicKey, // 新账户地址
        lamports: rent, // 租金
        space: ACCOUNT_SIZE, // 大小
        programId: TOKEN_PROGRAM_ID, // 归谁管
       })

       // 5. 初始化 Token 账户
       // 注意：createInitializeAccount3Instruction 需要 mint 地址
       const initializeTokenInstruction = createInitializeAccount3Instruction(
        tokenAccount.publicKey, // 要初始化的 Token 账户
        mint,                   // 归属的 Mint 地址
        payer.publicKey,        // Token 账户的所有者 (Owner)
        TOKEN_PROGRAM_ID,
       )
       
       // 6. 发送交易
       const tx = new Transaction().add(createAccountInstruction, initializeTokenInstruction)
       const signature = await sendAndConfirmTransaction(connection, tx, [payer, tokenAccount])
       
       console.log(`Token 账户创建成功!`);
       console.log(`Token 账户地址: ${tokenAccount.publicKey.toBase58()}`);
       console.log(`交易签名: ${signature}`);
       // 生成本地浏览器的链接
       console.log(`查看交易: https://explorer.solana.com/tx/${signature}?cluster=custom&customUrl=http%3A%2F%2F127.0.0.1%3A8899`);

    }
)();
