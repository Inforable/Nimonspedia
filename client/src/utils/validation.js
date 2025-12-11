// Validate required field
export const validateRequired = (value, fieldName = 'Field') => {
  if (value == null || value === '' || (typeof value === 'string' && value.trim() === '')) {
    return `${fieldName} wajib diisi`;
  }
  return null;
};

// Validate email format
export const validateEmail = (email) => {
  if (!email) return null; // Use with validateRequired for required emails
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return 'Format email tidak valid';
  }
  return null;
};

// Validate password strength
export const validatePassword = (password, options = {}) => {
  const {
    minLength = 8,
    requireUppercase = true,
    requireLowercase = true,
    requireNumber = true,
    requireSpecialChar = false,
  } = options;

  if (!password) return null;

  if (password.length < minLength) {
    return `Password minimal ${minLength} karakter`;
  }

  if (requireUppercase && !/[A-Z]/.test(password)) {
    return 'Password harus mengandung huruf kapital';
  }

  if (requireLowercase && !/[a-z]/.test(password)) {
    return 'Password harus mengandung huruf kecil';
  }

  if (requireNumber && !/\d/.test(password)) {
    return 'Password harus mengandung angka';
  }

  if (requireSpecialChar && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    return 'Password harus mengandung karakter khusus';
  }

  return null;
};

// Validate password confirmation
export const validatePasswordConfirmation = (password, confirmation) => {
  if (!confirmation) return null;
  
  if (password !== confirmation) {
    return 'Konfirmasi password tidak cocok';
  }
  return null;
};

// Validate phone number format (Indonesian)
export const validatePhone = (phone) => {
  if (!phone) return null;
  
  const phoneRegex = /^(\+62|62|0)[0-9]{9,12}$/;
  const cleanPhone = phone.replace(/\s/g, '');
  
  if (!phoneRegex.test(cleanPhone)) {
    return 'Format nomor telepon tidak valid';
  }
  return null;
};

// Validate minimum length
export const validateMinLength = (value, minLength, fieldName = 'Field') => {
  if (!value) return null;
  
  if (value.length < minLength) {
    return `${fieldName} minimal ${minLength} karakter`;
  }
  return null;
};

// Validate maximum length
export const validateMaxLength = (value, maxLength, fieldName = 'Field') => {
  if (!value) return null;
  
  if (value.length > maxLength) {
    return `${fieldName} maksimal ${maxLength} karakter`;
  }
  return null;
};

// Validate number range
export const validateNumberRange = (value, min, max, fieldName = 'Nilai') => {
  if (value == null) return null;
  
  const num = Number(value);
  
  if (isNaN(num)) {
    return `${fieldName} harus berupa angka`;
  }
  
  if (num < min || num > max) {
    return `${fieldName} harus antara ${min} dan ${max}`;
  }
  return null;
};

// Validate minimum value
export const validateMinValue = (value, min, fieldName = 'Nilai') => {
  if (value == null) return null;
  
  const num = Number(value);
  
  if (isNaN(num)) {
    return `${fieldName} harus berupa angka`;
  }
  
  if (num < min) {
    return `${fieldName} minimal ${min}`;
  }
  return null;
};

// Validate maximum value
export const validateFileSize = (file, maxSizeInMB) => {
  if (!file) return null;
  
  const maxSizeInBytes = maxSizeInMB * 1024 * 1024;
  
  if (file.size > maxSizeInBytes) {
    return `Ukuran file maksimal ${maxSizeInMB}MB`;
  }
  return null;
};

// Validate allowed file types
export const validateFileType = (file, allowedTypes) => {
  if (!file) return null;
  
  if (!allowedTypes.includes(file.type)) {
    const typeNames = allowedTypes.map(type => type.split('/')[1]).join(', ');
    return `Tipe file harus ${typeNames}`;
  }
  return null;
};

// Validate future date
export const validateFutureDate = (date, fieldName = 'Tanggal') => {
  if (!date) return null;
  
  const inputDate = new Date(date);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  
  if (inputDate < now) {
    return `${fieldName} tidak boleh di masa lalu`;
  }
  return null;
};

// Validate URL format
export const validateUrl = (url) => {
  if (!url) return null;
  
  try {
    new URL(url);
    return null;
  } catch {
    return 'Format URL tidak valid';
  }
};

// Combine multiple validators
export const combineValidators = (...validators) => {
  return (value) => {
    for (const validator of validators) {
      const error = validator(value);
      if (error) return error;
    }
    return null;
  };
};

// Validate entire form based on rules
export const validateForm = (values, rules) => {
  const errors = {};
  
  Object.keys(rules).forEach(field => {
    const validators = Array.isArray(rules[field]) ? rules[field] : [rules[field]];
    
    for (const validator of validators) {
      const error = validator(values[field], values);
      if (error) {
        errors[field] = error;
        break;
      }
    }
  });
  
  return errors;
};
