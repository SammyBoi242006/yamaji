import "dotenv/config";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { PrismaClient } from "@prisma/client";

type Content = {
  sources: Array<Record<string, unknown>>;
  kanji: Array<Record<string, unknown>>;
  kanjiReadings: Array<Record<string, unknown>>;
  kanjiMeanings: Array<Record<string, unknown>>;
  radicals: Array<Record<string, unknown>>;
  kanjiRadicals: Array<Record<string, unknown>>;
  vocabulary: Array<Record<string, unknown>>;
  vocabularyMeanings: Array<Record<string, unknown>>;
  vocabularyKanji: Array<Record<string, unknown>>;
  grammar: Array<Record<string, unknown>>;
  sentences: Array<Record<string, unknown>>;
  vocabularySentences: Array<Record<string, unknown>>;
  grammarSentences: Array<Record<string, unknown>>;
};

const prisma = new PrismaClient();
const contentPath = resolve(
  process.cwd(),
  "../datasets/processed/n5/content.json",
);

async function main() {
  const content = JSON.parse(
    await readFile(contentPath, "utf8"),
  ) as Content;

  await prisma.$transaction(
    async (tx) => {
      await tx.datasetSource.createMany({
        data: content.sources as never[],
        skipDuplicates: true,
      });
      await tx.radical.createMany({
        data: content.radicals as never[],
        skipDuplicates: true,
      });
      await tx.kanji.createMany({
        data: content.kanji as never[],
        skipDuplicates: true,
      });
      await tx.kanjiReading.createMany({
        data: content.kanjiReadings as never[],
        skipDuplicates: true,
      });
      await tx.kanjiMeaning.createMany({
        data: content.kanjiMeanings as never[],
        skipDuplicates: true,
      });
      await tx.vocabulary.createMany({
        data: content.vocabulary as never[],
        skipDuplicates: true,
      });
      await tx.vocabularyMeaning.createMany({
        data: content.vocabularyMeanings as never[],
        skipDuplicates: true,
      });
      await tx.vocabularyKanji.createMany({
        data: content.vocabularyKanji as never[],
        skipDuplicates: true,
      });
      await tx.grammarPattern.createMany({
        data: content.grammar as never[],
        skipDuplicates: true,
      });
      await tx.sentence.createMany({
        data: content.sentences as never[],
        skipDuplicates: true,
      });
      await tx.vocabularySentence.createMany({
        data: content.vocabularySentences as never[],
        skipDuplicates: true,
      });
      await tx.grammarSentence.createMany({
        data: content.grammarSentences as never[],
        skipDuplicates: true,
      });
      await tx.kanjiRadical.createMany({
        data: content.kanjiRadicals as never[],
        skipDuplicates: true,
      });
    },
    { timeout: 60_000 },
  );

  const [kanji, vocabulary, grammar, sentences] = await Promise.all([
    prisma.kanji.count({ where: { level: "N5" } }),
    prisma.vocabulary.count({ where: { level: "N5" } }),
    prisma.grammarPattern.count({ where: { level: "N5" } }),
    prisma.sentence.count({ where: { sourceId: { in: ["openjlpt-vocabulary", "openjlpt-grammar"] } } }),
  ]);
  console.log({ level: "N5", kanji, vocabulary, grammar, sentences });
}

main()
  .catch((error: unknown) => {
    console.error("N5 seed failed.", error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
