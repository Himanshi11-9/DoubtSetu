import fs from "fs/promises";
import path from "path";
import pdf from "pdf-parse";
import mammoth from "mammoth";

export const extractTextFromFile = async (file) => {
  const ext = path.extname(file.originalname).toLowerCase();

  if (ext === ".pdf") {
    const buffer = await fs.readFile(file.path);
    const data = await pdf(buffer);
    return data.text;
  }

  if (ext === ".docx") {
    const result = await mammoth.extractRawText({ path: file.path });
    return result.value;
  }

  return fs.readFile(file.path, "utf-8");
};

export const inferTopics = (text) => {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 4);

  const ignore = new Set(["about", "after", "before", "between", "their", "there", "these", "those", "which", "would", "could", "should", "notes", "chapter"]);
  const counts = words.reduce((acc, word) => {
    if (!ignore.has(word)) acc[word] = (acc[word] || 0) + 1;
    return acc;
  }, {});

  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([word]) => word[0].toUpperCase() + word.slice(1));
};
