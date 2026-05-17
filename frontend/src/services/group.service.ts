import apiClient from './apiClient';

export interface GroupMember {
  id: string;
  name: string;
  email: string;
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


const GROUPS_ENDPOINT = '/group';
// TODO: Reemplazar mock por integración real cuando exista /api/group
const groupService = {
  async getGroups(): Promise<Group[]> {
    return [
      {
        id: '1',
        name: 'Administradores',
        description: 'Grupo principal del sistema',
        createdAt: '2026-05-17T00:00:00Z',
        members: [
          {
            id: '1',
            name: 'Sebastian Chacon',
            email: 'sebastian@test.com',
          },
          {
            id: '2',
            name: 'Tony Clavel',
            email: 'tony@test.com',
          },
        ],
      },
      {
        id: '2',
        name: 'QA',
        description: 'Equipo encargado de testing y validaciones',
        createdAt: '2026-05-17T00:00:00Z',
        members: [
          {
            id: '3',
            name: 'Julio Oliva',
            email: 'julio@test.com',
          },
        ],
      },
      {
        id: '3',
        name: 'Frontend',
        description: 'Equipo de interfaces y experiencia de usuario',
        createdAt: '2026-05-17T00:00:00Z',
        members: [],
      },
    ];
  },

  async getGroupById(groupId: string): Promise<Group> {
    try {
      const response = await apiClient.get(
        `${GROUPS_ENDPOINT}/${groupId}`
      );

      return response.data?.data || response.data;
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