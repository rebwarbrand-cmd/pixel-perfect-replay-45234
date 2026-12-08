export function pageMeta(title: string, description: string) {
  return { meta: [{ title: `${title} | Brand koga` }, { name: "description", content: description }, { property: "og:title", content: `${title} | Brand koga` }, { property: "og:description", content: description }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] };
}