import UserRepository from "../repository/userRepository.js";

class UserService {
    static async getAllUsers() {
        const users = await UserRepository.findAllUsers();

        return users;
    }
}

export default UserService;