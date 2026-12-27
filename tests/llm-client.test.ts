import { afterEach, describe, expect, it } from "vitest";
import { getLlmModel } from "@/lib/llm/client";

describe("getLlmModel", () => {
  const original = process.env.LLM_MODEL;

  afterEach(() => {
    if (original === undefined) delete process.env.LLM_MODEL;
    else process.env.LLM_MODEL = original;
  });

  it("defaults to openai/gpt-oss-120b", () => {
    delete process.env.LLM_MODEL;
    expect(getLlmModel()).toBe("openai/gpt-oss-120b");
  });

  it("honors an explicit LLM_MODEL override", () => {
    process.env.LLM_MODEL = "openai/gpt-oss-20b";
    expect(getLlmModel()).toBe("openai/gpt-oss-20b");
  });
});
