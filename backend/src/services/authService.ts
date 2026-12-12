import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AppError } from '../errors/AppError';
import User from '../models/User';

export interface AuthUserDTO {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: unknown;
  password: unknown;
}

export interface LoginResult {
  token: string;
  user: AuthUserDTO;
}

function toAuthUserDTO(user: {
  _id: { toString(): string };
  name: string;
  email: string;
  role: string;
}): AuthUserDTO {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export async function registerUser({
  name,
  email,
  password,
}: RegisterInput): Promise<AuthUserDTO> {
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError('Email already registered', 409);
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  try {
    const user = await User.create({ name, email, password: hashedPassword });
    return toAuthUserDTO(user);
  } catch (err: unknown) {
    if (
      typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      (err as { code: unknown }).code === 11000
    ) {
      throw new AppError('Email already registered', 409);
    }

    throw err;
  }
}

export async function loginUser({
  email,
  password,
}: LoginInput): Promise<LoginResult> {
  if (typeof email !== 'string' || typeof password !== 'string') {
    throw new AppError('Invalid email or password', 401);
  }

  const user = await User.findOne({ email });
  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401);
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new Error('JWT_SECRET is not defined in environment variables');
  }

  const token = jwt.sign(
    { id: user._id.toString(), role: user.role },
    jwtSecret,
    { expiresIn: '1d' }
  );

  return {
    token,
    user: toAuthUserDTO(user),
  };
}

export async function getUserById(userId: string): Promise<AuthUserDTO> {
  const user = await User.findById(userId).select('-password');
  if (!user) {
    throw new AppError('Unauthorized', 401);
  }

  return toAuthUserDTO(user);
}
