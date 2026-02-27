const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

// In-memory user store
const users = [
    {
        id: 'usr_demo_citizen',
        name: 'Rajesh Kumar',
        phone: '9876543210',
        aadhaarLast4: '4321',
        district: 'Pune',
        state: 'Maharashtra',
        role: 'citizen',
        passwordHash: bcrypt.hashSync('citizen123', 10),
        createdAt: '2026-01-01T00:00:00Z',
    },
    {
        id: 'usr_demo_officer',
        name: 'Priya Sharma',
        phone: '9876543211',
        aadhaarLast4: '5678',
        district: 'Bengaluru',
        state: 'Karnataka',
        role: 'officer',
        passwordHash: bcrypt.hashSync('officer123', 10),
        createdAt: '2026-01-01T00:00:00Z',
    },
    {
        id: 'usr_demo_admin',
        name: 'Admin User',
        phone: '9000000000',
        aadhaarLast4: '0000',
        district: 'Delhi',
        state: 'Delhi',
        role: 'admin',
        passwordHash: bcrypt.hashSync('admin123', 10),
        createdAt: '2026-01-01T00:00:00Z',
    },
];

const authModel = {
    findByPhone(phone) {
        return users.find(u => u.phone === phone) || null;
    },

    findById(id) {
        return users.find(u => u.id === id) || null;
    },

    register({ name, phone, aadhaarLast4, district, state, password }) {
        if (this.findByPhone(phone)) {
            throw new Error('Phone number already registered');
        }

        if (!/^\d{4}$/.test(aadhaarLast4)) {
            throw new Error('Aadhaar last 4 digits must be exactly 4 numbers');
        }

        if (!/^\d{10}$/.test(phone)) {
            throw new Error('Phone must be exactly 10 digits');
        }

        if (!password || password.length < 6) {
            throw new Error('Password must be at least 6 characters');
        }

        const user = {
            id: `usr_${uuidv4().slice(0, 8)}`,
            name,
            phone,
            aadhaarLast4,
            district,
            state: state || 'Maharashtra',
            role: 'citizen',
            passwordHash: bcrypt.hashSync(password, 10),
            createdAt: new Date().toISOString(),
        };

        users.push(user);
        return user;
    },

    verifyPassword(user, password) {
        return bcrypt.compareSync(password, user.passwordHash);
    },

    /**
     * Return safe user object (no password hash)
     */
    sanitize(user) {
        const { passwordHash, ...safe } = user;
        return safe;
    },

    getAll() {
        return users.map(u => this.sanitize(u));
    },
};

module.exports = authModel;
