import UserRepository from "../repository/userRepository.js";

class UserService {
    static async getAllUsers(search, role, page, limit) {
        const pageNum = parseInt(page) || 1;
        const limitNum = parseInt(limit) || 10;
        const searchTerm = search || '';
        const roleFilter = role || ' ';

        const { users, total } = await UserRepository.findAllUsers(searchTerm, roleFilter, pageNum, limitNum);

        return {
            users,
            meta: {
                page: pageNum,
                limit: limitNum,
                totalItems: total,
                totalPages: Math.ceil(total / limitNum)
            }
        };
    }
}

export default UserService;