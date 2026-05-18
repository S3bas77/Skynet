import apiClient from './apiClient';

export interface GroupMember {
  userId: string;
  role?: string;
  createdAt?: string;
  user?: {
    id: string;
    name: string;
    email: string;
  };
}

export interface Group {
  id: string;
  name: string;
  description?: string;
  members?: GroupMember[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateGroupDto {
  name: string;
  description?: string;
}

export interface UpdateGroupDto {
  name?: string;
  description?: string;
}

export interface AddMemberDto {
  userId: string;
}

const GROUPS_ENDPOINT = '/groups';

const groupService = {
  async getGroups(): Promise<Group[]> {
    try {
      const response = await apiClient.get(GROUPS_ENDPOINT);
      const data = response.data?.data;

      if (Array.isArray(data)) {
        return data as Group[];
      }

      return (data?.items ?? response.data?.data ?? []) as Group[];
    } catch (error) {
      console.error('Error getting groups:', error);
      throw error;
    }
  },

  async getGroupById(groupId: string): Promise<Group> {
    try {
      const response = await apiClient.get(`${GROUPS_ENDPOINT}/${groupId}`);
      const data = response.data?.data || response.data;

      if (data && typeof data === 'object' && 'group' in data) {
        const rawGroup = (data as Record<string, unknown>).group as Group;
        const members = (data as Record<string, unknown>).members as GroupMember[] | undefined;
        return {
          ...rawGroup,
          members,
        };
      }

      return data as Group;
    } catch (error) {
      console.error(`Error getting group ${groupId}:`, error);
      throw error;
    }
  },

  async createGroup(payload: CreateGroupDto): Promise<Group> {
    try {
      const response = await apiClient.post(
        GROUPS_ENDPOINT,
        payload
      );

      return response.data?.data || response.data;
    } catch (error) {
      console.error('Error creating group:', error);
      throw error;
    }
  },

  async updateGroup(
    groupId: string,
    payload: UpdateGroupDto
  ): Promise<Group> {
    try {
      const response = await apiClient.put(
        `${GROUPS_ENDPOINT}/${groupId}`,
        payload
      );

      return response.data?.data || response.data;
    } catch (error) {
      console.error(`Error updating group ${groupId}:`, error);
      throw error;
    }
  },

  async deleteGroup(groupId: string): Promise<void> {
    try {
      await apiClient.delete(`${GROUPS_ENDPOINT}/${groupId}`);
    } catch (error) {
      console.error(`Error deleting group ${groupId}:`, error);
      throw error;
    }
  },

  async addMember(
    groupId: string,
    payload: AddMemberDto
  ): Promise<Group> {
    try {
      const response = await apiClient.post(
        `${GROUPS_ENDPOINT}/${groupId}/members`,
        payload
      );

      return response.data?.data || response.data;
    } catch (error) {
      console.error(`Error adding member to group ${groupId}:`, error);
      throw error;
    }
  },

  async removeMember(
    groupId: string,
    userId: string
  ): Promise<Group> {
    try {
      const response = await apiClient.delete(
        `${GROUPS_ENDPOINT}/${groupId}/members/${userId}`
      );

      return response.data?.data || response.data;
    } catch (error) {
      console.error(
        `Error removing member ${userId} from group ${groupId}:`,
        error
      );

      throw error;
    }
  },
};

export default groupService;