import base from '@gymcrm/config/eslint/base';

export default [...base, { languageOptions: { globals: { process: 'readonly', Buffer: 'readonly', console: 'readonly' } } }];
