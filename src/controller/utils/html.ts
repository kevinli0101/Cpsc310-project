export type P5Node = any;

export function isTag(node: P5Node, name: string): boolean {
	return node && typeof node.nodeName === "string" && node.nodeName.toLowerCase() === name.toLowerCase();
}

export function textContent(node: P5Node): string {
	let out = "";
	const walk = (n: P5Node): void => {
		if (!n) return;
		if (n.nodeName === "#text" && typeof n.value === "string") out += n.value;
		const kids: P5Node[] = (n.childNodes as P5Node[]) || [];
		for (const c of kids) walk(c);
	};
	walk(node);
	return out.trim();
}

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
