export interface Moderator {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  createdAt: string;
}

export interface ModeratorList {
  moderators: Moderator[];
  emailDomain: string;
}

export interface CreateModeratorInput {
  name: string;
  username: string;
  password: string;
}
