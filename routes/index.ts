import { type Express,urlencoded,json } from "express";
import { env } from "../config/envConfig.js";
import { centralLoggingEmitter, emitter, toggleEmitter } from "../utils/emiter.ts";
import { AppError } from "../types/express-error.ts";
import { createTables } from '../collections/tables.ts'
import type { routeRegistration } from "../types/globalTypes.ts";
import { userRoutes } from "./user/user.ts";
import { apiHeartBeat } from "../middleware/middleware.ts";
import { productRoutes } from "./products/product.ts";

const routePaths: routeRegistration = [
    {
        routepath: '/user',
        router: userRoutes,
        middlewares: [],
        authMiddleware: [apiHeartBeat]
    },
      {
        routepath: '/product',
        router: productRoutes,
        middlewares: [],
        authMiddleware: [apiHeartBeat]
      },
    //   {
    //     routepath: '/login',
    //     router: login,
    //     middlewares: [],
    //     authMiddleware: [apiHeartBeat]
    //   },
    //   {
    //     routepath: '/dashboard',
    //     router: dashboardRoutes,
    //     middlewares: [],
    //     authMiddleware: [apiHeartBeat, routerSanity]
    //   }
];

const registerApp = async (app: Express) => {
    try {
        const port = env.port
        centralLoggingEmitter()
        await createTables();
        // 👇 JSON body parser
        app.use(json({ limit: '10mb' }));
        app.use(urlencoded({ extended: true }));
        // 👇 Register routes
        for (const routes of routePaths) {
            emitter.emit('log', {
                msg: `Route Path: ${routes.routepath}`,
                level: 'info'
            })
            const router = await routes.router(...routes.authMiddleware, ...routes.middlewares);
            if (router) {
                app.use(routes.routepath, router);
            }
        }
        app.listen(port, () => {
            emitter.emit('log', {
                msg: `Server Running on Port: ${port}`,
                level: 'info'
            })
        })
    } catch (e) {
        const error = e as AppError;
        const orgError = new AppError(error.stack, error.message, 500, registerApp.name, 'Server Error');
        emitter.emit('error', {
            msg: orgError.message,
            stack: orgError.stack!,
            level: orgError.level,
            code: error.statusCode,
            methodName: error.methodName
        });
        toggleEmitter('off')
    }
}
export default registerApp;
