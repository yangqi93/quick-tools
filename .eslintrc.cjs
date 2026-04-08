/* eslint-env node */
module.exports = {
  root: true,
  env: {
    browser: true,
    es2021: true,
    node: true,
  },
  extends: [
    'eslint:recommended',
  ],
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
  },
  rules: {
    // 允许省略分号（Vue SFC + Vite 项目通用配置）
    'semi': ['warn', 'always'],
    'no-unexpected-multiline': 'warn',
    // 关闭一些容易误报的规则
    'no-unused-vars': 'off',
    'no-redeclare': 'off',
  },
  // 让 ESLint 正确识别 .vue 文件的 <script setup> 部分
  overrides: [
    {
      files: ['**/*.vue'],
      parser: 'vue-eslint-parser',
      parserOptions: {
        parser: 'espree',
        ecmaFeatures: { jsx: false },
      },
      rules: {
        'no-unused-vars': 'off',
        'no-redeclare': 'off',
      },
    },
  ],
}
