import type { MDXContent } from "mdx/types";
import automotive from "./automotive/intro.mdx";
import beautyFashion from "./beauty-fashion/intro.mdx";
import business from "./business/intro.mdx";
import crafts from "./crafts/intro.mdx";
import education from "./education/intro.mdx";
import entertainment from "./entertainment/intro.mdx";
import food from "./food/intro.mdx";
import gaming from "./gaming/intro.mdx";
import gardening from "./gardening/intro.mdx";
import healthFitness from "./health-fitness/intro.mdx";
import homeDiy from "./home-diy/intro.mdx";
import lifestyle from "./lifestyle/intro.mdx";
import news from "./news/intro.mdx";
import outdoors from "./outdoors/intro.mdx";
import parenting from "./parenting/intro.mdx";
import personalFinance from "./personal-finance/intro.mdx";
import pets from "./pets/intro.mdx";
import sports from "./sports/intro.mdx";
import tech from "./tech/intro.mdx";
import travel from "./travel/intro.mdx";

/** Each niche page's intro, keyed by niche slug. The text is stack127's, unchanged. */
export const nicheIntros: Record<string, MDXContent> = {
  automotive,
  "beauty-fashion": beautyFashion,
  business,
  crafts,
  education,
  entertainment,
  food,
  gaming,
  gardening,
  "health-fitness": healthFitness,
  "home-diy": homeDiy,
  lifestyle,
  news,
  outdoors,
  parenting,
  "personal-finance": personalFinance,
  pets,
  sports,
  tech,
  travel,
};
