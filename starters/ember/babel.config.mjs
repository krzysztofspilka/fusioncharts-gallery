/** Babel compiles Ember's templates and decorators, and takes the types out. */
export default {
  plugins: [
    ["@babel/plugin-transform-typescript", { allExtensions: true, onlyRemoveTypeImports: true, allowDeclareFields: true }],
    "babel-plugin-ember-template-compilation",
    ["module:decorator-transforms", { runtime: { import: "decorator-transforms/runtime-esm" } }],
    ["@babel/plugin-transform-runtime", { useESModules: true, regenerator: false }],
  ],
};
