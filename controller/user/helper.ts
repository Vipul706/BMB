import type {  Request, Response } from 'express'
import supabase from '../../config/db.config.ts';
import { AppError } from '../../types/express-error.ts';
import { emitter } from '../../utils/emiter.ts';
import type { createUserRequestBody, getAllUserData, SignLoginResponse, SignOutResponse } from './types.ts'


async function signup(req: Request, res: Response): Promise<Response<SignLoginResponse>> {
    try {
        const { name, email, password_hash, type, phone_number, address } = req.body as createUserRequestBody;

        // 1️⃣ Create user in Supabase Authentication
        const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
            email,
            password: password_hash,
            email_confirm: true,
        });
        if (authError) {
            return res.status(400).json({
                errorCode: "Auth_Create_Failed",
                error: authError,
            });
        }
        // 2️⃣ Insert user profile in your custom users table
        const { error: dbError } = await supabase.from("users").insert({
            id: authUser.user.id,      // <-- Same UUID as auth.users
            name,
            email,
            password_hash: password_hash,   // hash if needed
            type: type ?? "user",
            phone_number: phone_number ?? null,
            address: address ?? null,
        });

        if (dbError) {
            return res.status(400).json({
                errorCode: "DB_Insert_Failed",
                error: dbError,
            });
        }

        // 3️⃣ Optionally auto-login the user after signup
        const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
            email,
            password: password_hash,
        });

        if (loginError) {
            return res.status(201).json({
                errorCode: "NO_ERROR",
                message: "User created but auto-login failed",
                user: authUser.user,
            });
        }

        return res.status(201).json({
            errorCode: "NO_ERROR",
            session: loginData.session,
            user: loginData.user,
        });

    } catch (e) {
        const error = e as AppError;
        const orgError = new AppError(error.stack, error.message, 500, getAllUsers.name, 'Server Error');
        emitter.emit('error', {
            msg: orgError.message,
            stack: orgError.stack!,
            level: orgError.level,
            code: error.statusCode,
            methodName: error.methodName
        });
        return res.status(orgError.statusCode).json({ errorCode: orgError.message, error: orgError });
    }
}


async function getAllUsers(_req: Request, res: Response): Promise<Response<getAllUserData>> {
    try {
        emitter.emit('log', {
            msg: `Controller Initialize for ${getAllUsers.name}`,
            level: 'info'
        });
        const { data, error } = await supabase.from('users').select('*');
        if (error) return res.status(400).json({ errorCode: 'Server Error', error });
        return res.json({ errorCode: "NO_ERROR", data: data });
    } catch (e) {
        const error = e as AppError;
        const orgError = new AppError(error.stack, error.message, 500, getAllUsers.name, 'Server Error');
        emitter.emit('error', {
            msg: orgError.message,
            stack: orgError.stack!,
            level: orgError.level,
            code: error.statusCode,
            methodName: error.methodName
        });
        return res.status(orgError.statusCode).json({ errorCode: orgError.message, error: orgError });
    }
}


async function login(req: Request, res: Response): Promise<Response<SignLoginResponse>> {
    try {
        emitter.emit('log', {
            msg: `Controller Initialize for ${login.name}`,
            level: 'info'
        });
        const { email, password } = req.body;

        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password
        });
        if (error)
            return res.status(401).json({ errorCode: "Invalid_Credentials", error });

        return res.json({
            errorCode: "NO_ERROR",
            session: data.session,  // contains access_token + refresh_token
            user: data.user
        });
    } catch (e) {
        const error = e as AppError;
        const orgError = new AppError(error.stack, error.message, 500, login.name, 'Server Error');
        emitter.emit('error', {
            msg: orgError.message,
            stack: orgError.stack!,
            level: orgError.level,
            code: error.statusCode,
            methodName: error.methodName
        });
        return res.status(orgError.statusCode).json({ errorCode: orgError.message, error: orgError });
    }
}

async function signout(req: Request, res: Response): Promise<Response<SignOutResponse>> {
    try {
        const token = req.headers['token'] as string;
        if (!token) {
            return res.status(401).json({ errorCode: 'Invalid_Token' });
        }

        const { error } = await supabase.auth.admin.signOut(token);

        if (error) {
            return res.status(500).json({ errorCode: 'Server_Error', error });
        }

        return res.json({ errorCode: 'NO_ERROR' });
    } catch (e) {
        console.error(e);
        return res.status(500).json({ errorCode: 'Server_Error', error: e });
    }
}


export {
    getAllUsers,
    login,
    signout,
    signup
}