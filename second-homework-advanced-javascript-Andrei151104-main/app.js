function render(input, values) {
    const isObject = (v) => (typeof v === "object" && v !== null && !Array.isArray(v)) || Array.isArray(v);
    if (!isObject(input) && !Array.isArray(input)) throw new Error("InvalidType");
    if (typeof values !== "object" || values === null) throw new Error("InvalidType");

    if (!Array.isArray(input) && typeof input === "object" && Object.keys(input).length === 0)
        return "";

    const substitute = (s) =>
        String(s).replace(/\$\{([^}]+)\}/g, (_, k) => (k in values ? String(values[k]) : ""));

    const renderNode = (node) => {
        if (typeof node === "string") return substitute(node);
        const tag = node.tag;
        const attrs = node.attrs || {};
        let out = "<" + tag;
        Object.keys(attrs).forEach((k) => {
            const v = attrs[k];
            if (typeof v === "string") {
                out += ` ${k}="${substitute(v)}"`;
            } else if (typeof v === "boolean") {
                if (v) out += ` ${k}`;
            }
        });
        out += ">";
        const children = node.children || [];
        out += children.map(renderNode).join("");
        out += `</${tag}>`;
        return out;
    };

    if (Array.isArray(input)) return input.map(renderNode).join("");
    return renderNode(input);
}

function parse(markup) {
    if (typeof markup !== "string") throw new Error("InvalidMarkup");
    const s = markup.trim();
    let i = 0;
    const len = s.length;
    const roots = [];
    const stack = [];

    while (i < len) {
        if (s[i] === "<") {
            const j = s.indexOf(">", i);
            if (j === -1) throw new Error("InvalidMarkup");
            const tagContent = s.slice(i + 1, j).trim();
            if (tagContent.length === 0) throw new Error("InvalidMarkup");

            if (tagContent[0] === "/") {
                const tagName = tagContent.slice(1).trim();
                if (stack.length === 0) throw new Error("InvalidMarkup");
                const node = stack.pop();
                if (node.tag !== tagName) throw new Error("InvalidMarkup");
                if (stack.length === 0) roots.push(node);
                else stack[stack.length - 1].children.push(node);
                i = j + 1;
            } else {
                const m = tagContent.match(/^([^\s/>]+)/);
                if (!m) throw new Error("InvalidMarkup");
                const tagName = m[1];
                const attrs = {};
                const rest = tagContent.slice(tagName.length).trim();
                if (rest.length > 0) {
                    const attrRegex = /([^\s=]+)(?:="([^"]*)")?/g;
                    let am;
                    while ((am = attrRegex.exec(rest))) {
                        const key = am[1];
                        const val = am[2];
                        if (val === undefined) attrs[key] = true;
                        else attrs[key] = val;
                    }
                }
                const node = { tag: tagName, attrs: attrs, children: [] };
                stack.push(node);
                i = j + 1;
            }
        } else {
            const j = s.indexOf("<", i);
            const end = j === -1 ? len : j;
            const text = s.slice(i, end);
            if (text.length > 0) {
                if (stack.length === 0) {
                    if (text.trim().length !== 0) throw new Error("InvalidMarkup");
                } else {
                    stack[stack.length - 1].children.push(text);
                }
            }
            i = end;
        }
    }

    if (stack.length !== 0) throw new Error("InvalidMarkup");
    if (roots.length === 0) return null;
    if (roots.length === 1) return roots[0];
    return roots;
}

module.exports = { render, parse };
