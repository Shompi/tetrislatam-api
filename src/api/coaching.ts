import { APIError } from "../extends/api_errors.ts";
import { API_URL } from "./helpers.ts";

export type APICoach = {
  id: string;
  name: string;
  about_me: string | null;
  is_active: boolean;
};

export type APICoachCreationData = {
  name: string;
  about_me?: string | null;
  is_active?: boolean;
};

export type APICoachUpdateData = Partial<Omit<APICoach, "id">>;

export type APICoachSocial = {
  id: string;
  /** The ID of the coach this social network belongs to */
  coach_id: string;
  /** The url to the profile of the coach for this social network */
  profile_url: string;
};

export type APISocialCreationData = {
  coach_id: string;
  profile_url: string;
};

export type APIStudent = {
  /** Discord ID or unique identifier for this student. */
  id: string;
  name: string;
};

export type APIStudentCreationData = APIStudent;

export type APICoachingTicket = {
  id: number;
  hash: string;
  student_id: string;
  coach_id: string | null;
  ingame_name: string;
  preferred_games: string[];
  target_skills: string[];
  comment: string | null;
  is_open: boolean;
  is_claimed: boolean;
  is_deleted: boolean;
  created_at: string;
  discord_channel: string;
  discord_message: string;
  createdAt: string, // Sequelize added field
  updatedAt: string, // Sequelize added field
};

type TicketEditableFields = Pick<
  APICoachingTicket,
  | "ingame_name"
  | "preferred_games"
  | "target_skills"
  | "comment"
  | "discord_channel"
  | "discord_message"
>;

export type APICoachingTicketCreationData = Partial<TicketEditableFields> & {
  student_id: string;
  ingame_name: string;
};

export type APICoachingTicketPatchData = Partial<
  TicketEditableFields & Pick<APICoachingTicket, "is_open">
>;

const Routes = {
  Coach: {
    getAll: `${API_URL}/coaching/coach` as const,
    get: (id: string) => `${API_URL}/coaching/coach/${id}` as const,
    getTickets: (coach_id: string) =>
      `${API_URL}/coaching/coach/${coach_id}/tickets` as const,
    /** This endpoint needs authentication */
    create: `${API_URL}/coaching/coach` as const,
    /** This endpoint needs authentication */
    update: (id: string) => `${API_URL}/coaching/coach/${id}` as const,
    /** This endpoint needs authentication */
    delete: (id: string) => `${API_URL}/coaching/coach/${id}` as const,
  },
  Student: {
    get: (id: string) => `${API_URL}/coaching/students/${id}` as const,
    getTickets: (id: string) =>
      `${API_URL}/coaching/students/${id}/tickets` as const,
    /** This endpoint needs authentication */
    create: `${API_URL}/coaching/students` as const,
  },
  Tickets: {
    get: (id: string) => `${API_URL}/coaching/tickets/${id}` as const,
    /** This endpoint needs authentication */
    create: `${API_URL}/coaching/tickets` as const,
    /** This endpoint needs authentication */
    update: (id: string) => `${API_URL}/coaching/tickets/${id}` as const,
    /** This endpoint needs authentication */
    claim: (id: string, coach_id: string) =>
      `${API_URL}/coaching/tickets/${id}/claim?coachId=${coach_id}` as const,
    /** This endpoint needs authentication */
    delete: (id: string) => `${API_URL}/coaching/tickets/${id}` as const,
  },
};

async function request<T>(
  path: string,
  method: "GET" | "POST" | "PATCH" | "DELETE" = "GET",
  token?: string,
  body?: unknown,
): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = token;

  const response = await fetch(path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!response.ok) {
    const error = (await response.json().catch(() => ({}))) as { message?: string };

    throw new APIError(
      {
        code: response.status,
        api_message: error.message ?? "Unknown error",
        path,
        method,
      },
      "The API responded with an error.",
    );
  }

  return (await response.json()) as T;
}

function required(value: string, name: string) {
  if (!value) throw new Error(`You must provide ${name} to this function.`);
  return value;
}

export const CoachingAPI = {
  coaches: {
    getAll: async () => {
      const response = await fetch(Routes.Coach.getAll, { method: "GET" });

      const data = (await response.json()) as APICoach[];

      return data;
    },
    get: async (id: string) => {
      if (!id) throw new Error("You must provide a coach id to this function.");

      const response = await fetch(Routes.Coach.get(id), { method: "GET" });

      const data = (await response.json()) as APICoach;

      return data;
    },
    getTickets: async (coach_id: string) => {
      if (!coach_id)
        throw new Error("You must provide a coach id to this function.");

      const response = await fetch(Routes.Coach.getTickets(coach_id), {
        method: "GET",
      });

      const data = (await response.json()) as APICoachingTicket[];

      return data;
    },
    create: async (token: string, data: APICoachCreationData) => {
      if (!token)
        throw new Error(
          "You must provide an authorization token to this function.",
        );

      const response = await fetch(Routes.Coach.create, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: token,
        },
        body: JSON.stringify(data),
      });

      if (response.status === 200) {
        return (await response.json()) as Promise<APICoach>;
      } else {
        console.error(response.body)
        return null
      }
    },
    update: async (token: string, id: string, data: APICoachUpdateData) => {
      if (!token)
        throw new Error(
          "You must provide an authorization token to this function.",
        );
      if (!id) throw new Error("You must provide a coach id to this function.");

      const response = await fetch(Routes.Coach.update(id), {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: token,
        },
        body: JSON.stringify(data),
      });

      if (response.status !== 200) {
        const data = (await response
          .json()
          .catch(() => ({ message: "Unknown error" }))) as { message: string };

        throw new APIError(
          {
            code: response.status,
            api_message: data.message ?? "Unknown error",
            path: Routes.Coach.update(id),
            method: "PATCH",
          },
          "The API responded with an error.",
        );
      }

      return (await response.json()) as Promise<APICoach>;
    },
    /** This function will return either a boolean<true> result or throw an error. */
    delete: async (token: string, id: string) => {
      if (!token)
        throw new Error(
          "You must provide an authorization token to this function.",
        );
      if (!id) throw new Error("You must provide a coach id to this function.");

      const response = await fetch(Routes.Coach.delete(id), {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: token,
        },
      });

      if (response.status !== 200) {
        const data = (await response
          .json()
          .catch(() => ({ message: "Unknown error" }))) as { message: string };

        throw new APIError(
          {
            code: response.status,
            api_message: data.message ?? "Unknown error",
            path: Routes.Coach.delete(id),
            method: "DELETE",
          },
          "The API responded with an error.",
        );
      }

      return true;
    },
  },
  students: {
    get: async (id: string) => {
      if (!id)
        throw new Error("You must provide a student id to this function.");

      const response = await fetch(Routes.Student.get(id), { method: "GET" });

      return (await response.json()) as Promise<APIStudent>;
    },
    create: async (token: string, data: APIStudentCreationData) => {
      if (!token)
        throw new Error(
          "You must provide an authorization token to this function.",
        );

      const response = await fetch(Routes.Student.create, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: token,
        },
        body: JSON.stringify(data),
      });

      if (response.status !== 201) {
        const data = (await response
          .json()
          .catch(() => ({ message: "Unknown error" }))) as { message: string };

        throw new APIError(
          {
            code: response.status,
            api_message: data.message ?? "Unknown error",
            path: Routes.Student.create,
            method: "POST",
          },
          "The API responded with an error.",
        );
      }

      return (await response.json()) as Promise<APIStudent>;
    },
    getTickets: async (id: string) => {
      if (!id)
        throw new Error("You must provide a student id to this function.");

      const response = await fetch(Routes.Student.getTickets(id), {
        method: "GET",
      });

      const tickets = await response.json();

      return tickets as {
        student: APIStudent;
        tickets: APICoachingTicket[];
      };
    },
  },
  tickets: {
    get: async (messageId: string) =>
      request<APICoachingTicket>(
        Routes.Tickets.get(required(messageId, "a message id")),
      ),
    create: async (token: string, data: APICoachingTicketCreationData) =>
      request<APICoachingTicket>(
        Routes.Tickets.create, "POST", required(token, "a token"), data,
      ),
    update: async (token: string, messageId: string, data: APICoachingTicketPatchData) =>
      request<APICoachingTicket>(
        Routes.Tickets.update(required(messageId, "a message id")),
        "PATCH", required(token, "a token"), data,
      ),
    delete: async (token: string, messageId: string) =>
      request<APICoachingTicket>(
        Routes.Tickets.delete(required(messageId, "a message id")),
        "DELETE", required(token, "a token"),
      ),
    claim: async (token: string, messageId: string, coach_id: string) =>
      request<APICoachingTicket>(
        Routes.Tickets.claim(
          required(messageId, "a message id"),
          required(coach_id, "a coach id"),
        ),
        "POST", required(token, "a token"),
      ),
  },
};
