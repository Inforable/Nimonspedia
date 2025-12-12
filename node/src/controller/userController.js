import UserService from "../service/userService.js";
import { sanitizeData } from "../util/sanitizer.js";

class UserController {
    async getUsers(req, res) {
        try {
            const { search, role, page, limit } = sanitizeData(req.query);

            const result = await UserService.getAllUsers(search, role, page, limit);

            res.status(200).json({
                success: true,
                data: result.users,
                meta : result.meta
            });
        } catch (error) {
            console.error('Get Users Error:', error);
            res.status(500).json({
                success: false,
                message: 'Terjadi kesalahan pada server'
            });
        }
    }
}

export default new UserController();