interface DisplayableUser {
  name: string;
  avatarUrl?: string | null;
  handle?: string | null;
}

export function resolveAvatarUrl(user: DisplayableUser): string {
  return (
    user.avatarUrl ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=random`
  );
}

export function resolveHandle(user: DisplayableUser): string {
  return user.handle || `@${user.name.toLowerCase().replace(/\s+/g, '')}`;
}
