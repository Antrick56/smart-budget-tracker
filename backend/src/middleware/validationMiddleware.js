/**
 * Factory that returns Express middleware which validates req.body against
 * a simple schema object.
 *
 * Schema format:
 *   {
 *     fieldName: { required: true, type: 'string', min: 1, max: 255 },
 *     amount:    { required: true, type: 'number', gt: 0 },
 *     type:      { required: true, type: 'string', oneOf: ['income','expense'] },
 *     month:     { required: true, type: 'number', min: 1, max: 12 },
 *   }
 */
function validate(schema) {
  return (req, res, next) => {
    const errors = [];

    for (const [field, rules] of Object.entries(schema)) {
      const value = req.body[field];

      // Required check
      if (rules.required && (value === undefined || value === null || value === '')) {
        errors.push(`${field} is required.`);
        continue;
      }

      // Skip further checks if the field is optional and not provided
      if (value === undefined || value === null) continue;

      // Reject string literals like "undefined", "null", "NaN"
      if (typeof value === 'string' && ['undefined', 'null', 'nan'].includes(value.trim().toLowerCase())) {
        errors.push(`${field} contains an invalid value.`);
        continue;
      }

      // Type check
      if (rules.type === 'string' && typeof value !== 'string') {
        errors.push(`${field} must be a string.`);
        continue;
      }
      if (rules.type === 'number') {
        const num = Number(value);
        const isBlankString = typeof value === 'string' && value.trim() === '';
        if (typeof value === 'boolean' || Array.isArray(value) || isBlankString || !Number.isFinite(num)) {
          errors.push(`${field} must be a number.`);
          continue;
        }
      }
      if (rules.type === 'integer') {
        const num = Number(value);
        const isBlankString = typeof value === 'string' && value.trim() === '';
        if (
          typeof value === 'boolean' ||
          Array.isArray(value) ||
          isBlankString ||
          !Number.isFinite(num) ||
          !Number.isInteger(num)
        ) {
          errors.push(`${field} must be an integer.`);
          continue;
        }
      }
      if (rules.type === 'date') {
        let validDate = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
        if (validDate) {
          const [y, m, d] = value.split('-').map(Number);
          const dt = new Date(Date.UTC(y, m - 1, d));
          validDate =
            dt.getUTCFullYear() === y &&
            dt.getUTCMonth() === m - 1 &&
            dt.getUTCDate() === d;
        }
        if (!validDate) {
          errors.push(`${field} must be a valid date.`);
          continue;
        }
      }

      // String length
      if (rules.type === 'string' && typeof value === 'string') {
        if (rules.min !== undefined && value.trim().length < rules.min) {
          errors.push(`${field} must be at least ${rules.min} characters.`);
        }
        if (rules.max !== undefined && value.length > rules.max) {
          errors.push(`${field} must be at most ${rules.max} characters.`);
        }
      }

      // Number / Integer range
      if (rules.type === 'number' || rules.type === 'integer') {
        const num = Number(value);
        if (rules.gt !== undefined && num <= rules.gt) {
          errors.push(`${field} must be greater than ${rules.gt}.`);
        }
        if (rules.gte !== undefined && num < rules.gte) {
          errors.push(`${field} must be at least ${rules.gte}.`);
        }
        if (rules.min !== undefined && num < rules.min) {
          errors.push(`${field} must be at least ${rules.min}.`);
        }
        if (rules.max !== undefined && num > rules.max) {
          errors.push(`${field} must be at most ${rules.max}.`);
        }
      }

      // Enum / allowlist
      if (rules.oneOf && !rules.oneOf.includes(value)) {
        errors.push(`${field} must be one of: ${rules.oneOf.join(', ')}.`);
      }

      // Email pattern (simple check)
      if (rules.email && typeof value === 'string') {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(value)) {
          errors.push(`${field} must be a valid email address.`);
        }
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({ success: false, message: errors.join(' ') });
    }

    next();
  };
}

module.exports = { validate };
