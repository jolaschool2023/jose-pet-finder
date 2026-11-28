export const queryKeys = {
  auth: {
    me: ['auth', 'me'] as const,
  },
  users: {
    me: ['users', 'me'] as const,
    posts: (params: Record<string, unknown>) => ['users', 'me', 'posts', params] as const,
    sightings: (params: Record<string, unknown>) =>
      ['users', 'me', 'sightings', params] as const,
  },
  pets: {
    all: ['pets'] as const,
    list: (params: Record<string, unknown>) => ['pets', 'list', params] as const,
    detail: (slug: string) => ['pets', 'detail', slug] as const,
  },
  sightings: {
    all: ['sightings'] as const,
    list: (params: Record<string, unknown>) => ['sightings', 'list', params] as const,
    byPet: (petId: string) => ['sightings', 'pet', petId] as const,
  },
  messages: {
    byPet: (petId: string) => ['messages', 'pet', petId] as const,
  },
  notifications: {
    all: ['notifications'] as const,
  },
};
