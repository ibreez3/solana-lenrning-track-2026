import { 
    Keypair, 
    Connection,
    LAMPORTS_PER_SOL 
} from "@solana/web3.js";
import { 
    createMint, 
    TOKEN_PROGRAM_ID 
} from "@solana/spl-token";

/**
 * 脚本：使用 Helper 创建 Mint 账户 (create_mint_helper)
 * 
 * 逻辑简述：
 * 这个脚本展示了如何使用 @solana/spl-token 库提供的 `createMint` 辅助函数来快速创建一个 Mint 账户。
 * 这是开发中最常用的方式，因为它内部封装了：
 * 1. 计算租金
 * 2. 创建 SystemProgram.createAccount 指令
 * 3. 创建 createInitializeMintInstruction 指令
 * 4. 发送并确认交易
 * 
 * 主要参数：
 * - payer: 支付交易费和租金的账户
 * - mintAuthority: 拥有铸币权限的账户
 * - freezeAuthority: 拥有冻结权限的账户 (可选)
 * - decimals: 代币精度
 * 
 * 注意事项：
 * - 这种方式更简洁，适合大多数标准场景。
 * - 如果需要在一个交易中组合其他指令（例如创建 Mint 的同时创建 ATA），则需要使用手动构建 Transaction 的方式 (参考 mint_account.ts)。
 */
(async () => {
    // 1. 连接到本地 Solana 网络
    const connection = new Connection("http://127.0.0.1:8899", "confirmed");

    // 2. 创建并资助 Payer 账户
    const payer = Keypair.generate();
    const airdropSignature = await connection.requestAirdrop(payer.publicKey, 1 * LAMPORTS_PER_SOL);
    
    const latestBlockHash = await connection.getLatestBlockhash();
    await connection.confirmTransaction({
        blockhash: latestBlockHash.blockhash,
        lastValidBlockHeight: latestBlockHash.lastValidBlockHeight,
        signature: airdropSignature,
    });
    console.log(`Payer 准备就绪: ${payer.publicKey.toBase58()}`);

    // 3. 使用“抽象”后的 helper 函数创建 Mint
    console.log("正在使用 createMint helper 函数创建 Mint 账户...");
    
    const mintPublicKey = await createMint(
        connection,       // 连接
        payer,            // 支付手续费和租金的人
        payer.publicKey,  // mintAuthority: 谁有权铸造代币
        null,             // freezeAuthority: 谁有权冻结 (null 表示没人)
        6,                // decimals: 精度
        undefined,        // keypair: 可选，如果不传会自动生成一个新的
        undefined,        // confirmOptions
        TOKEN_PROGRAM_ID  // Token Program ID
    );

    console.log(`Mint 账户创建成功 (抽象方式)!`);
    console.log(`生成的 Mint 地址: ${mintPublicKey.toBase58()}`);
})();
