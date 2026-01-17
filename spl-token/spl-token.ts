/** Challenge: Mint an SPL Token 
  * 
  * In this challenge, you will create an SPL token! 
  * 
  * Goal: 
  *   Mint an SPL token in a single transaction using Web3.js and the SPL Token library. 
  * 
  * Objectives: 
  *   1. Create an SPL mint account. 
  *   2. Initialize the mint with 6 decimals and your public key (feePayer) as the mint and freeze authorities. 
  *   3. Create an associated token account for your public key (feePayer) to hold the minted tokens. 
  *   4. Mint 21,000,000 tokens to your associated token account. 
  *   5. Sign and send the transaction. 
  */ 
 
 import { 
   Keypair, 
   Connection, 
   sendAndConfirmTransaction, 
   SystemProgram, 
   Transaction,
   LAMPORTS_PER_SOL, 
 } from "@solana/web3.js"; 
 
 import { 
   createAssociatedTokenAccountInstruction, 
   createInitializeMint2Instruction, 
   createMintToInstruction, 
   createMintToCheckedInstruction, 
   MINT_SIZE, 
   getMinimumBalanceForRentExemptMint, 
   TOKEN_PROGRAM_ID, 
   getAssociatedTokenAddressSync, 
 
   ASSOCIATED_TOKEN_PROGRAM_ID 
 } from "@solana/spl-token"; 
 
 import bs58 from "bs58"; 
 
 // Import our keypair from the wallet file 
 // 使用环境变量中的 SECRET (通常在挑战环境中已预充值)
 // 挑战环境中不需要进行充值
 const feePayer = Keypair.fromSecretKey( 
   bs58.decode(process.env.SECRET!) 
 ); 
 
 //Create a connection to the RPC endpoint 
 const connection = new Connection( 
   process.env.RPC_ENDPOINT || "http://localhost:8899", 
   "confirmed" 
 ); 
 
 // Entry point of your TypeScript code (we will call this) 
 async function main() { 
   try { 
     console.log(`Using Fee Payer: ${feePayer.publicKey.toBase58()}`);

     // Generate a new keypair for the mint account 
     const mint = Keypair.generate(); 
 
     const mintRent = await getMinimumBalanceForRentExemptMint(connection); 
 
     // START HERE 

     // Create the mint account 
     const createAccountIx = SystemProgram.createAccount({
        fromPubkey: feePayer.publicKey,
        newAccountPubkey: mint.publicKey,
        lamports: mintRent,
        space: MINT_SIZE,
        programId: TOKEN_PROGRAM_ID,
     });
 
 
     // Initialize the mint account 
     // Set decimals to 6, and the mint and freeze authorities to the fee payer (you). 
     const initializeMintIx = createInitializeMint2Instruction(
        mint.publicKey,
        6, // decimals
        feePayer.publicKey, // mint authority
        feePayer.publicKey, // freeze authority
        TOKEN_PROGRAM_ID
     );
 
 
     // Create the associated token account 
     const associatedTokenAccount = getAssociatedTokenAddressSync(
        mint.publicKey,
        feePayer.publicKey,
        false,
        TOKEN_PROGRAM_ID,
        ASSOCIATED_TOKEN_PROGRAM_ID
     );

     const createAssociatedTokenAccountIx = createAssociatedTokenAccountInstruction(
        feePayer.publicKey, // payer
        associatedTokenAccount, // ata
        feePayer.publicKey, // owner
        mint.publicKey, // mint
        TOKEN_PROGRAM_ID,
        ASSOCIATED_TOKEN_PROGRAM_ID
     );
 
 
     // Mint 21,000,000 tokens to the associated token account 
     const mintAmount = 21_000_000 * 10 ** 6;
     
     // 使用 createMintToCheckedInstruction 会更安全，因为它会检查 decimals
     const mintToCheckedIx = createMintToCheckedInstruction(
        mint.publicKey, // mint
        associatedTokenAccount, // destination
        feePayer.publicKey, // authority
        mintAmount, // amount
        6 // decimals
     );
 
 
     const recentBlockhash = await connection.getLatestBlockhash(); 
 
     const transaction = new Transaction({ 
       feePayer: feePayer.publicKey, 
       blockhash: recentBlockhash.blockhash, 
       lastValidBlockHeight: recentBlockhash.lastValidBlockHeight 
     }).add( 
         createAccountIx, 
         initializeMintIx, 
         createAssociatedTokenAccountIx, 
         mintToCheckedIx 
     ); 
 
     const transactionSignature = await sendAndConfirmTransaction( 
       connection, 
       transaction, 
       [feePayer, mint]  // This is the list of signers. Who should be signing this transaction? 
       // feePayer 需要签名 (付钱), mint 需要签名 (证明它是这个新账户的所有者)
     ); 
 
     console.log("Mint Address:", mint.publicKey.toBase58()); 
     console.log("Transaction Signature:", transactionSignature); 
     console.log(`Explorer: https://explorer.solana.com/tx/${transactionSignature}?cluster=custom&customUrl=http%3A%2F%2Flocalhost%3A8899`);

   } catch (error) { 
     console.error(`Oops, something went wrong: ${error}`); 
   } 
 } 

 main();
