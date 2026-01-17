# 简介
当区块链技术从概念走向规模化落地，Solana 凭借超高吞吐量、近乎零成本的交易体验，早已成为去中心化金融（DeFi）、Web3 应用与 NFT 生态的核心承载平台。2025年全球黑客松吸引近万名开发者集结，技术迭代持续加速，生态版图不断扩容——如今，Solana 正引领着下一代互联网金融的重构浪潮，而你，是否准备好参与到这场变革？

本次训练营集结多家社区、高校、项目方，更有多位顶级导师，为你搭建从入门到实战的全链路成长体系，助你快速掌握核心技术栈，链接生态核心资源，从入门到就业，一站直达。

🌟 10+优质华语项目毕业现场直聘，毕业即内推，学习过程即可积累实战经验，不再纸上谈兵。

🔝 进阶式成长：从基础认知到项目实战，再到企业级解决方案实践；每阶段 2个月，共计 6个月的时间完成 Solana 生态开发技术精通！

🧑 顶级导师全程护航：Solana 基金会核心技术专家、生态头部项目资深开发者组成导师团亲自授课，每周专属 Office Hour 实时答疑，从技术难点拆解到项目思路梳理，全程陪伴式指导，帮你避开学习弯路。

💎 毕业生奖励：NFT毕业认证，Solana 生态项目空投与优先权；

💻 搭配 HackQuest 网站 Solana Learning Track，模块化自学，轻松掌握学习进度，查漏补缺。

## Season 1 - 区块链技术 101

+ Jan 6th - Feb 6th

+ 线上公开课直播

+ 针对对象：有编程基础，可完全不了解Solana

> **目标：了解 Solana技术基础，能熟练掌握 Solana 技术栈从0到1开发小项目（链上分析/写合约/做个小项目）**

### 前置环境准备

#### Solana环境

目前可以采用 官方的本地开发环境，直接运行 `solana-test-validator` 即可启动一个本地的 Solana 节点。  
同时，也可以采用 [Solana Playground](https://playground.solana.com/) 来进行开发，无需本地环境。

个人推荐，采用 Docker 的方式去部署一个本地的 Solana 节点，具体可以参考: [docker-compose.yaml](docker-compose.yaml)


#### 开发环境

推荐使用 Node.js 18 版本，同时安装 `@solana/web3.js` 库。

```bash
npm install @solana/web3.js
npm install @solana/spl-token
```

Python 环境也可以安装 `solana` 库，用于与 Solana 节点进行交互。
Python 3.14版本

```bash
pip3 install solana
```

#### 其他工具

- [Solana CLI](https://docs.solana.com/cli/install-solana-cli-tools)
- [Solana Explorer](https://explorer.solana.com/)
- [Solana SDK](https://docs.solana.com/developing/clients/javascript-sdk)




### Task 1: 铸造一个 SPL 代币
任务地址： [铸造一个 SPL 代币](https://learn.blueshift.gg/zh-CN/challenges/typescript-mint-an-spl-token)

#### 任务要求
------
SPL 代币程序，特别是使用 TypeScript 铸造一些代币，应该是您作为 Solana 开发者旅程的起点。

如果您是 SPL 代币程序的新手，请先按照[本课程学习](https://learn.blueshift.gg/zh-CN/courses/spl-token-with-web3js/introduction)！

在本次挑战中，我们将实现四个简单的指令：

创建一个铸币：使用原始指令或 SDK 提供的抽象指令创建一个 Mint Account。

初始化铸币：使用原始指令或 SDK 提供的抽象指令初始化创建的 Mint Account。铸币应具有 6 位小数，铸币权限设置为运行代码的钱包，并且没有冻结权限。

创建一个关联代币账户：使用原始指令或 SDK 提供的抽象指令创建并初始化一个 Associated Token Account。

铸造 2100 万代币：将 2100 万（21,000,000）新创建的代币铸造到新创建的 Associated Token Account 中。

------

#### 代码
代码参考：[mint-spl-token.ts](./spl-token/mint-spl-token.ts)

SPL Token 相关的学习可参考：[SPL Token 课程](./spl-token/spl-token.readme.md)
