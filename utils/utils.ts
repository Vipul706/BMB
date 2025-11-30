import supabase from "../config/db.config.ts";
import { env } from "../config/envConfig.ts";
import { AppError } from "../types/express-error.ts";
import type { LogLevel, ParsedError } from "../types/globalTypes.ts";
import jwt, { type JwtPayload } from 'jsonwebtoken';
const secret = env.JWTKEY;

async function errorParser(
    error: unknown,
    methodName: string,
    level: LogLevel = 'fatal',
    code: number = 500
): Promise<ParsedError> {
    const isError = error instanceof Error;

    const stack = isError ? error.stack ?? 'No stack trace' : 'No stack trace';
    const message = isError ? error.message ?? 'Error' : String(error);
    const name = isError ? error.name ?? 'Server Error' : 'UnknownError';

    const existingError = await supabase
        .from('app_errors')
        .select('*')
        .eq('stack_trace', stack)
        .eq('method_name', methodName);

    if (!existingError) {
        await supabase
            .from('app_errors')
            .insert([{
                error_message: message,
                method_name: methodName || errorParser.name,
                level,
                stack_trace: stack,
            }]);
    }

    return {
        name,
        method: methodName,
        message,
        stack,
        level,
        code,
    };
}


async function errorGenerator(fnName: string, message: string, code: number = 500, level: LogLevel = 'fatal', method: string = '', stack: string) {
    const error = new AppError();
    error.message = message
    error.name = fnName
    error.level = level
    error.statusCode = code
    error.methodName = method
    error.stack = stack
    return error
}

async function createToken(payload: JwtPayload): Promise<string> {
    return jwt.sign(payload, secret, {
        expiresIn: '24h'
    })
}
async function verifyToken(token: string): Promise<JwtPayload | unknown> {
    try {
        const payload = jwt.verify(token, secret);
        return payload;
    } catch (error) {
        // Token is invalid, expired, or tampered with
        return error;
    }
}

export {
    errorGenerator,
    errorParser,
    createToken,
    verifyToken
}