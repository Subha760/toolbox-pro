const localAiPipelines = new Map<string, Promise<any>>();

function getLocalAiPipeline(task: string, model: string) {
  const key = `${task}:${model}`;
  if (!localAiPipelines.has(key)) {
    localAiPipelines.set(
      key,
      import("@huggingface/transformers")
        .then(({ pipeline, env }) => {
          env.allowLocalModels = false;
          env.useBrowserCache = true;
          return pipeline(task as any, model, { dtype: "q8" });
        })
        .catch((error) => {
          localAiPipelines.delete(key);
          throw error;
        }),
    );
  }
  return localAiPipelines.get(key)!;
}

function cosine(a: ArrayLike<number>, b: ArrayLike<number>) {
  let dot = 0,
    aa = 0,
    bb = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i += 1) {
    dot += a[i] * b[i];
    aa += a[i] ** 2;
    bb += b[i] ** 2;
  }
  return dot / (Math.sqrt(aa) * Math.sqrt(bb) || 1);
}

function rowsFromTensor(tensor: any): number[][] {
  const data = Array.from(tensor.data as ArrayLike<number>);
  const rows = tensor.dims?.[0] || 1;
  const width = data.length / rows;
  return Array.from({ length: rows }, (_, row) =>
    data.slice(row * width, (row + 1) * width),
  );
}


let running = false;
self.addEventListener("message", async (event: MessageEvent<{mode:string;text:string;second:string}>) => {
  if(running)return;running=true;
  const {mode,text,second}=event.data;
  let result="";
  const setResult=(value:string)=>{result=value;};
  try {
      if (mode === "sentiment") {
        const classifier = await getLocalAiPipeline(
          "sentiment-analysis",
          "Xenova/distilbert-base-uncased-finetuned-sst-2-english",
        );
        const output = await classifier(text.slice(0, 4000));
        const best = Array.isArray(output) ? output[0] : output;
        setResult(
          `${String(best.label).replace("POSITIVE", "Positive").replace("NEGATIVE", "Negative")} · ${(best.score * 100).toFixed(1)}% confidence`,
        );
      } else {
        const embed = await getLocalAiPipeline(
          "feature-extraction",
          "Xenova/all-MiniLM-L6-v2",
        );
        if (mode === "similarity") {
          if (!second.trim()) throw new Error("Enter both passages.");
          const vectors = rowsFromTensor(
            await embed([text, second], { pooling: "mean", normalize: true }),
          );
          setResult(
            `Semantic similarity: ${(Math.max(0, cosine(vectors[0], vectors[1])) * 100).toFixed(1)}%`,
          );
        } else if (mode === "summary") {
          const sentences =
            text
              .match(/[^.!?]+[.!?]+|[^.!?]+$/g)
              ?.map((item) => item.trim())
              .filter(Boolean) ?? [];
          if (sentences.length < 2)
            throw new Error("Enter at least two sentences.");
          const vectors = rowsFromTensor(
            await embed(sentences.slice(0, 40), {
              pooling: "mean",
              normalize: true,
            }),
          );
          const centroid = vectors[0].map(
            (_, col) =>
              vectors.reduce((sum, row) => sum + row[col], 0) / vectors.length,
          );
          const keep = Math.max(1, Math.ceil(vectors.length * 0.3));
          const chosen = vectors
            .map((row, index) => ({ index, score: cosine(row, centroid) }))
            .sort((a, b) => b.score - a.score)
            .slice(0, keep)
            .sort((a, b) => a.index - b.index);
          setResult(chosen.map(({ index }) => sentences[index]).join(" "));
        } else {
          const words = text.toLowerCase().match(/[a-z][a-z-]{3,}/g) ?? [];
          const stop = new Set([
            "this",
            "that",
            "with",
            "from",
            "have",
            "will",
            "your",
            "about",
            "there",
            "their",
            "what",
            "when",
            "where",
            "which",
            "would",
            "could",
            "should",
            "into",
            "than",
            "then",
            "they",
            "them",
            "were",
            "been",
            "being",
          ]);
          const candidates = [
            ...new Set(words.filter((word) => !stop.has(word))),
          ].slice(0, 35);
          if (!candidates.length)
            throw new Error("Enter a longer English passage.");
          const vectors = rowsFromTensor(
            await embed([text.slice(0, 4000), ...candidates], {
              pooling: "mean",
              normalize: true,
            }),
          );
          const ranked = candidates
            .map((word, index) => ({
              word,
              score: cosine(vectors[0], vectors[index + 1]),
            }))
            .sort((a, b) => b.score - a.score)
            .slice(0, 10);
          setResult(ranked.map(({ word }) => word).join(", "));
        }
      }

    self.postMessage({result});
  } catch(error) {
    self.postMessage({error:error instanceof Error?error.message:"Local inference failed."});
  } finally {running=false;}
});
