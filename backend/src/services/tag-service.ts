import { prisma } from "../config/prisma.js";

const DEFAULT_TAGS = [
  { name: "Compras", normalizedName: "compras", color: "#D4AD55" },
  { name: "Social", normalizedName: "social", color: "#63B5B0" },
  { name: "Hogar", normalizedName: "hogar", color: "#E6A57E" },
  { name: "Trabajo", normalizedName: "trabajo", color: "#4D8C9D" },
  { name: "Ocio", normalizedName: "ocio", color: "#D98EAD" },
  { name: "Estudios", normalizedName: "estudios", color: "#7986CB" },
  { name: "Deporte", normalizedName: "deporte", color: "#C96F60" },
  { name: "Salud", normalizedName: "salud", color: "#78A98B" },
  { name: "Alimentación", normalizedName: "alimentacion", color: "#9FA85A" },
  { name: "Autocuidado", normalizedName: "autocuidado", color: "#AD8BC7" },
];

export async function getTags(userId: string) {
  const query = {
    where: {
      userId,
      normalizedName: {
        in: DEFAULT_TAGS.map((tag) => tag.normalizedName),
      },
    },
  };

  let tags = await prisma.tag.findMany(query);

  const missingTags = DEFAULT_TAGS.filter(
    (defaultTag) =>
      !tags.some((tag) => tag.normalizedName === defaultTag.normalizedName),
  );

  if (missingTags.length > 0) {
    await prisma.tag.createMany({
      data: missingTags.map((tag) => ({ ...tag, userId })),
      skipDuplicates: true,
    });

    tags = await prisma.tag.findMany(query);
  }

  return tags.sort(
    (a, b) =>
      DEFAULT_TAGS.findIndex((tag) => tag.normalizedName === a.normalizedName) -
      DEFAULT_TAGS.findIndex((tag) => tag.normalizedName === b.normalizedName),
  );
}
