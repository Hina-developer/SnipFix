const parser = require('@babel/parser');
const traverse = require('@babel/traverse').default;
const generate = require('@babel/generator').default;
const t = require('@babel/types');

function refactorCode(code, issues) {
  const ast = parser.parse(code, { sourceType: 'module', plugins: ['jsx'] });

  const processedFunctions = new Set();
  const stateVariables = [];

  traverse(ast, {
    VariableDeclarator(path) {
      if (t.isCallExpression(path.node.init) && path.node.init.callee.name === 'useState') {
        stateVariables.push(path.node.id.name);
      }
    },
    CallExpression(path) {
      const name = path.node.callee.name;
      if (!name) return;

      if (issues.some(i => i.type === 'duplicate_function' && i.node === path.node && !processedFunctions.has(name))) {
        processedFunctions.add(name);
        // Wrap repeated function in a helper
        const parentBlock = path.findParent(p => p.isBlockStatement());
        if (!parentBlock) return;
        const helperName = `_refactored_${name}`;
        if (!parentBlock.node.body.some(n => t.isFunctionDeclaration(n) && n.id.name === helperName)) {
          const helper = t.functionDeclaration(
            t.identifier(helperName),
            [],
            t.blockStatement([t.expressionStatement(t.cloneNode(path.node, true))])
          );
          parentBlock.node.body.unshift(helper);
        }
        path.replaceWith(t.callExpression(t.identifier(helperName), []));
      }
    }
  });

  // Suggest combined state hook
  let combinedStateSnippet = '';
  if (stateVariables.length > 1) {
    combinedStateSnippet = `// Suggestion: combine multiple useState hooks:\nconst [state, setState] = useState({ ${stateVariables.join(', ')} });`;
  }

  const output = generate(ast, { quotes: 'double' }).code;
  return combinedStateSnippet + '\n' + output;
}

module.exports = { refactorCode };