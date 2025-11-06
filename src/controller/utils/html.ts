import * as parse5 from "parse5";

export type P5Node = any;

export function isTag(node: P5Node, name: string): boolean {
	return node && typeof node.nodeName === "string" && node.nodeName.toLowerCase() === name.toLowerCase();
}

// export function getAttr(el: P5Node, name: string): string | undefined {
// 	const attrs = el?.attrs as Array<{ name: string; value: string }> | undefined;
// 	const hit = attrs?.find((a) => a.name.toLowerCase() === name.toLowerCase());
// 	return hit?.value;
// }
//
// export function textContent(node: P5Node): string {
// 	let out = "";
// 	const walk = (n: P5Node): void => {
// 		if (!n) return;
// 		if (n.nodeName === "#text" && typeof n.value === "string") out += n.value;
// 		const kids: P5Node[] = (n.childNodes as P5Node[]) || [];
// 		for (const c of kids) walk(c);
// 	};
// 	walk(node);
// 	return out.replace(/\s+/g, " ").trim();
// }

export function findAll(node: P5Node, predicate: (n: P5Node) => boolean): P5Node[] {
	const acc: P5Node[] = [];
	const dfs = (n: P5Node): void => {
		if (!n) return;
		if (predicate(n)) acc.push(n);
		const kids: P5Node[] = (n.childNodes as P5Node[]) || [];
		for (const c of kids) dfs(c);
	};
	dfs(node);
	return acc;
}

// export function firstChildTag(node: P5Node, tag: string): P5Node | undefined {
// 	const kids: P5Node[] = (node?.childNodes as P5Node[]) || [];
// 	return kids.find((k) => isTag(k, tag));
// }
//
// export function allChildrenTags(node: P5Node, tag: string): P5Node[] {
// 	const kids: P5Node[] = (node?.childNodes as P5Node[]) || [];
// 	return kids.filter((k) => isTag(k, tag));
// }
//
// export function norm(s: string | null | undefined): string {
// 	return (s ?? "").replace(/\s+/g, " ").trim();
// }
//
// export function pickText(node: P5Node | undefined): string {
// 	return node ? textContent(node) : "";
// }

export { parse5 };
