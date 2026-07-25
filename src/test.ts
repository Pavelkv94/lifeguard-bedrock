// import {
//     BedrockRuntimeClient,
//     ConverseCommand,
//   } from "@aws-sdk/client-bedrock-runtime";
//   //import { config } from "dotenv";
//   //config();
  
  
//   const region = process.env.AWS_REGION ?? "eu-central-1";
  
//   const modelId =
//     process.env.BEDROCK_CHAT_MODEL_ID ??
//     "eu.anthropic.claude-haiku-4-5-20251001-v1:0";
  
//   const client = new BedrockRuntimeClient({
//     region,
//   });
  
//   async function main(): Promise<void> {
//     const command = new ConverseCommand({
//       modelId,
//       messages: [
//         {
//           role: "user",
//           content: [
//             {
//               text: "Reply with exactly: LifeGuide SDK connection works",
//             },
//           ],
//         },
//       ],
//       inferenceConfig: {
//         maxTokens: 30,
//         temperature: 0,
//       },
//     });
  
//     const startedAt = Date.now();
//     const response = await client.send(command);
//     const totalLatencyMs = Date.now() - startedAt;
  
//     const text =
//       response.output?.message?.content
//         ?.map((block) => block.text)
//         .filter((part): part is string => typeof part === "string")
//         .join("") ?? "";
  
//     console.log(
//       JSON.stringify(
//         {
//           text,
//           stopReason: response.stopReason,
//           usage: response.usage,
//           bedrockLatencyMs: response.metrics?.latencyMs,
//           totalLatencyMs,
//         },
//         null,
//         2,
//       ),
//     );
//   }
  
//   main().catch((error: unknown) => {
//     if (error instanceof Error) {
//       console.error(`${error.name}: ${error.message}`);
//     } else {
//       console.error("Unknown error:", error);
//     }
  
//     process.exitCode = 1;
//   });