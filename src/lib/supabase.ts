// Deprecated. We are now database-free.
export const supabase = {
  channel: () => ({
    on: () => ({
      subscribe: () => {}
    }),
    subscribe: () => {}
  }),
  removeChannel: () => {}
};
