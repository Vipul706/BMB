import Joi from 'joi';

// Step 1: Define the validation schema
const envSchema = Joi.object({
  PORT: Joi.number().required(),
  ENV: Joi.string().allow('PROD','LOCAL').required(),
  SUPABASE_URL:Joi.string().required(),
  SUPABASE_SERVICE_ROLE_KEY:Joi.string().required(),
  JWTKEY:Joi.string().required()
}).unknown(); // allow other env vars to pass through

export {
    envSchema
}