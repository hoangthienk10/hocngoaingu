import rawData from "@/data/vocabulary.json";
import type { VocabTopic, VocabWord, VocabularyDataset } from "@/types/vocab";

const dataset = rawData as VocabularyDataset;

export function getAllTopics(): VocabTopic[] {
  return dataset.topics;
}

export function getTopicById(id: string): VocabTopic | undefined {
  return dataset.topics.find((topic) => topic.id === id);
}

export function getAllWords(): VocabWord[] {
  return dataset.topics.flatMap((topic) => topic.words);
}

export function getTotalWordCount(): number {
  return dataset.topics.reduce((sum, topic) => sum + topic.words.length, 0);
}
