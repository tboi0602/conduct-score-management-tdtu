import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getEventAccess: vi.fn(),
  count: vi.fn(),
  findMany: vi.fn(),
}));

vi.mock("@services/events/event-access.service", () => ({ getEventAccess: mocks.getEventAccess }));
vi.mock("@config/prisma", () => ({
  prisma: {
    class: { count: mocks.count, findMany: mocks.findMany },
    $transaction: (queries: Promise<unknown>[]) => Promise.all(queries),
  },
}));

import { listFacultyClasses } from "@services/academic/faculty-class.service";

const pagination = { page: 1, limit: 10, skip: 0 };
const classInFaculties = (...facultyIds: string[]) => ({
  major: { is: { AND: facultyIds.map((facultyId) => ({ facultyId })) } },
});

describe("faculty-class catalog filters", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.count.mockResolvedValue(0);
    mocks.findMany.mockResolvedValue([]);
  });

  it("applies a faculty filter without requiring a major", async () => {
    mocks.getEventAccess.mockResolvedValue({ manageAnyUnit: true, facultyId: null });

    await listFacultyClasses("user-1", pagination, { facultyId: "faculty-1" });

    const where = classInFaculties("faculty-1");
    expect(mocks.count).toHaveBeenCalledWith({ where });
    expect(mocks.findMany).toHaveBeenCalledWith(expect.objectContaining({ where }));
  });

  it("intersects the requested faculty and major with the user's faculty scope", async () => {
    mocks.getEventAccess.mockResolvedValue({ manageAnyUnit: false, facultyId: "faculty-1" });

    const result = await listFacultyClasses("user-1", pagination, {
      facultyId: "faculty-2",
      majorId: "major-2",
    });

    const where = {
      ...classInFaculties("faculty-2", "faculty-1"),
      majorId: "major-2",
    };
    expect(mocks.count).toHaveBeenCalledWith({ where });
    expect(mocks.findMany).toHaveBeenCalledWith(expect.objectContaining({ where }));
    expect(result.items).toEqual([]);
  });
});
