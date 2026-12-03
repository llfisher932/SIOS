import prisma from "../db.js";
import type { FormResponseStatus, StaffRole } from "../generated/prisma/enums.js";
import type { AccountSummary } from "./account.model.js";

enum Status {
    URGENT = "URGENT",
    UNREAD = "UNREAD",
    REVISIT = "REVISIT",
    READ = "READ",
    PENDING = "PENDING",
    CONFIRMED = "CONFIRMED",
    DENIED = "DENIED"
} 
const statusOrder = Object.values(Status);

export type FormResponsePreview = {
    id: number,
    title: string,
    status: string,
    assignedName: string,
    assignedAt: Date,
    updatedAt: Date,
    userID: number,
};

export type SearchFilters = {
  q: string | undefined;
  status: string | undefined;
  sort: string | undefined;
};

export async function getFormResponseData(id: number){
    const formResponse = await prisma.formResponse.findUnique({
        where: {id},
        select: {
            title: true,
            status: true,
            assignedName: true,
            assignedAt: true,
            updatedAt: true,
            userID: true,
            formResponseQuestions: true
        }
    });
    if(!formResponse) {
        return null;
    }
    return {
        id,
        title: formResponse.title,
        status: formResponse.status,
        assignedName: formResponse.assignedName,
        assignedAt: formResponse.assignedAt,
        updatedAt: formResponse.updatedAt,
        userID: formResponse.userID,
        formResponseQuestions: formResponse.formResponseQuestions
    }
}

export async function deleteFormResponse(id: number) {
    try {
        const deletedFormResponse = await prisma.formResponse.delete({
            where: {id}
        });
        return deletedFormResponse;
    } catch(error) {
        return error;
    }
}

export async function tagFormResponse(id: number, status: Status) {
    const updatedFormResponse = await prisma.formResponse.update(
        {
            where: {id},
            data:{
                status: status
            }
        }
    );
    return updatedFormResponse;
}


export async function searchFormResponse(filters: SearchFilters): Promise<{ formResponses: FormResponsePreview[] }> {
    const status = filters.status;
    const sort = filters.sort;
    const terms = filters.q?.trim() ?? "";

    const results = await prisma.formResponse.findMany({
        where: {
            status: status as keyof typeof FormResponseStatus,
            OR: [
                {title: {
                    contains: terms,
                    mode: "insensitive"
                }},
                {assignedName: {
                    contains: terms,
                    mode: "insensitive"
                }},
            ],
        },
        select: {
            id: true,
            title: true,
            status: true,
            assignedName: true,
            assignedAt: true,
            updatedAt: true,
            userID: true
        },
    });

    const formResponses = results.flatMap((a): FormResponsePreview[] => {
        return [
            {
                id: a.id,
                title: a.title,
                status: a.status,
                assignedName: a.assignedName,
                assignedAt: a.assignedAt,
                updatedAt: a.updatedAt,
                userID: a.userID,
            },
        ];
    });
    switch (sort) {
        case ("NAME"):
            formResponses.sort(
                (x, y) =>
                    x.assignedName.split(" ").pop()![0]!.localeCompare(y.assignedName.split(" ").pop()![0]!)
            );
            break;
        case ("DATE"):
            formResponses.sort(
                (x, y) =>
                    x.assignedAt.getTime() - y.assignedAt.getTime()
            );
            break;
        default:
            formResponses.sort(
                (x, y) =>
                    statusOrder.indexOf(x.status as Status) - statusOrder.indexOf(y.status as Status)
            );
            break;
    }
    return { formResponses };
}

