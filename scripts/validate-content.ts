import { validateContent } from '../src/domain/validators';

const result = validateContent();
console.log(JSON.stringify(result, null, 2));
if (!result.ok) process.exit(1);
