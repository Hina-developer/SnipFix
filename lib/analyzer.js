const parser = require('@babel/parser');
const traverse = require('@babel/traverse').default;

function analyzeCode(code) {
  const ast = parser.parse(code, { sourceType: 'module', plugins: ['jsx'] });
  const issues = [];

  const functionCalls = {};
  const stateHooks = {};

  traverse(ast, {
    CallExpression(path) {
      const name = path.node.callee.name;
      if (!name) return;

      // Track repeated function calls
      functionCalls[name] = (functionCalls[name] || 0) + 1;
      if (functionCalls[name] > 1) {
        issues.push({ type: 'duplicate_function', name, node: path.node });
      }

      // Track useState hooks
      if (name === 'useState') {
        const parent = path.findParent(p => p.isVariableDeclarator());
        if (parent && parent.node.id && parent.node.id.name) {
          const hookName = parent.node.id.name;
          stateHooks[hookName] = (stateHooks[hookName] || 0) + 1;
          if (stateHooks[hookName] > 1) {
            issues.push({ type: 'duplicate_state', name: hookName, node: parent.node });
          }
        }
      }
    }
  });

  return issues;
}

module.exports = { analyzeCode };