import { Router, type RequestHandler } from "express"
import { emitter } from "../../utils/emiter.ts";
import { getAllUsers } from "../../controller/index.ts";
import { checkAdminToken } from "../../middleware/middleware.ts";
import { upload } from "../../utils/multer.ts";

const productRoutes = async (...middlewares: RequestHandler[]) => {
    emitter.emit('log', {
        msg: `Routes Initialize for Products`,
        level: 'info'
    })
    const route = Router();
    route.get('/getAllProducts', ...middlewares, getAllUsers)
    route.post('/addProduct', ...middlewares, upload.array('images', 5), checkAdminToken, getAllUsers)
    route.post('/deleteProduct', ...middlewares, checkAdminToken, getAllUsers)
    route.post('/updateProduct', ...middlewares, checkAdminToken, getAllUsers)
    route.get('/getProduct', ...middlewares, getAllUsers)

    return route;
}

export { productRoutes }