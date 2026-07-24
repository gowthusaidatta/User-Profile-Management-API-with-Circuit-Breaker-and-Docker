"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MySqlUserRepository = void 0;
class MySqlUserRepository {
    client;
    constructor(client) {
        this.client = client;
    }
    async findById(id) {
        const [rows] = await this.client.execute('SELECT id, name, email, registrationDate FROM users WHERE id = ?', [id]);
        if (rows.length === 0) {
            return null;
        }
        const row = rows[0];
        return {
            id: row.id,
            name: row.name,
            email: row.email,
            registrationDate: new Date(row.registrationDate),
        };
    }
    async findByEmail(email) {
        const [rows] = await this.client.execute('SELECT id, name, email, registrationDate FROM users WHERE email = ?', [email]);
        if (rows.length === 0) {
            return null;
        }
        const row = rows[0];
        return {
            id: row.id,
            name: row.name,
            email: row.email,
            registrationDate: new Date(row.registrationDate),
        };
    }
    async create(user) {
        await this.client.execute('INSERT INTO users (id, name, email, registrationDate) VALUES (?, ?, ?, ?)', [user.id, user.name, user.email, user.registrationDate]);
        return user;
    }
    async update(id, updates) {
        const fieldsToUpdate = [];
        const values = [];
        if (updates.name !== undefined) {
            fieldsToUpdate.push('name = ?');
            values.push(updates.name);
        }
        if (updates.email !== undefined) {
            fieldsToUpdate.push('email = ?');
            values.push(updates.email);
        }
        if (fieldsToUpdate.length === 0) {
            return this.findById(id);
        }
        values.push(id);
        const query = `UPDATE users SET ${fieldsToUpdate.join(', ')} WHERE id = ?`;
        const [result] = await this.client.execute(query, values);
        if (result.affectedRows === 0) {
            return null;
        }
        return this.findById(id);
    }
    async delete(id) {
        const [result] = await this.client.execute('DELETE FROM users WHERE id = ?', [id]);
        return result.affectedRows > 0;
    }
}
exports.MySqlUserRepository = MySqlUserRepository;
