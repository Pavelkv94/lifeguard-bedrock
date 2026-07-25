import { Controller, Get } from '@nestjs/common';
import { BedrockService } from './bedrock.service';
import { cosineSimilarity } from './cosine-similarity';

@Controller('bedrock')
export class BedrockController {
  constructor(private readonly bedrockService: BedrockService) { }

  @Get('smoke')
  smokeTest() {
    return this.bedrockService.smokeTest();
  }

  @Get('embedding-smoke')
  async embeddingSmokeTest() {
    const embedding = await this.bedrockService.createEmbedding(
      'A foreigner can apply for a PESEL number at a municipal office.',
    );

    const magnitude = Math.sqrt(
      embedding.reduce((sum, value) => sum + value * value, 0),
    );

    return {
      dimensions: embedding.length,
      magnitude,
      preview: embedding.slice(0, 5),
    };
  }

  @Get('embedding-similarity')
async embeddingSimilarityTest() {
  const texts = {
    pesel:
      'A foreign resident can apply for a PESEL number at a municipal office.',
    identity:
      'The municipality issues identification numbers to foreigners living in Poland.',
    pasta:
      'Boil the pasta in salted water and serve it with tomato sauce.',
  };

  const [peselEmbedding, identityEmbedding, pastaEmbedding] =
    await Promise.all([
      this.bedrockService.createEmbedding(texts.pesel),
      this.bedrockService.createEmbedding(texts.identity),
      this.bedrockService.createEmbedding(texts.pasta),
    ]);

  return {
    texts,
    similarities: {
      peselToIdentity: cosineSimilarity(
        peselEmbedding,
        identityEmbedding,
      ),
      peselToPasta: cosineSimilarity(peselEmbedding, pastaEmbedding),
      identityToPasta: cosineSimilarity(
        identityEmbedding,
        pastaEmbedding,
      ),
    },
  };
}
}