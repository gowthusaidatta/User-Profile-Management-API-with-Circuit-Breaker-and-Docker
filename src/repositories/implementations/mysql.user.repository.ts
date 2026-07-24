import { IUserRepository } from '../interfaces/user.repository.interface';
import { User } from '../../models/user.entity';
import mysql from 'mysql2/promise';

export class MySqlUserRepository implements IUserRepository {
  constructor(private client: mysql.Pool | mysql.Connection | mysql.PoolConnection) {}

  async findById(id: string): Promise<User | null> {
    const [rows] = await this.client.execute<mysql.RowDataPacket[]>(
      'SELECT id, name, email, registrationDate FROM users WHERE id = ?',
      [id]
    );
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

  async findByEmail(email: string): Promise<User | null> {
    const [rows] = await this.client.execute<mysql.RowDataPacket[]>(
      'SELECT id, name, email, registrationDate FROM users WHERE email = ?',
      [email]
    );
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

  async create(user: User): Promise<User> {
    await this.client.execute(
      'INSERT INTO users (id, name, email, registrationDate) VALUES (?, ?, ?, ?)',
      [user.id, user.name, user.email, user.registrationDate]
    );
    return user;
  }

  async update(id: string, updates: Partial<User>): Promise<User | null> {
    const fieldsToUpdate: string[] = [];
    const values: any[] = [];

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
    const [result] = await this.client.execute<mysql.ResultSetHeader>(query, values);
    
    if (result.affectedRows === 0) {
      return null;
    }
    return this.findById(id);
  }

  async delete(id: string): Promise<boolean> {
    const [result] = await this.client.execute<mysql.ResultSetHeader>(
      'DELETE FROM users WHERE id = ?',
      [id]
    );
    return result.affectedRows > 0;
  }
}
