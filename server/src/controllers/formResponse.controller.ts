import type { Request, Response } from "express";
import * as formResponseModel from "../models/formResponse.model.js"
import { currentAccount } from "../middleware/requireAuth.js";

const STATUSES = ["PENDING", "READ", "UNREAD", "URGENT", "REVISIT", "CONFIRMED", "DENIED"] as const;
const FILTERS = ["TAG", "NAME", "DATE"] as const;

function pick<T extends string>(value: unknown, options: readonly T[]): T | undefined {
  return options.find((option) => option === value);
}

export async function getFormResponse(req: Request, res: Response) {
    const id = Number(req.params.id);
    try{
        const formTemplateData = await formResponseModel.getFormResponseData(id)
        res.status(200).json(formTemplateData);
        if (!formTemplateData) {
            res.status(404).json({ error: "Form response not found" });
            return;
        }
    }
    catch(error) {
        res.status(500).json({error});
    }
}

export async function deleteFormResponse(req: Request, res: Response) {
    const id = Number(req.params.id);
    try{
        const formTemplateData = await formResponseModel.deleteFormResponse(id)
        res.status(200).json({message: "Sucessfully deleted form response!"});
    }
    catch(error) {
        res.status(500).json({error});
    }
}

export async function tagFormResponse(req: Request, res: Response)
{
    const id = Number(req.params.id);
    const { status } = req.body;
    try{
        const updatedFormResponse = await formResponseModel.tagFormResponse(id, status)
        res.status(200).json(updatedFormResponse);
    }
    catch(error)
    {
        res.status(500).json({error});
    }
}

export async function searchFormResponse(req: Request, res: Response) {
  const { q, status, filter } = req.query;
  const result = await formResponseModel.searchFormResponse({
    q: typeof q === "string" ? q : undefined,
    status: pick(status, STATUSES),
    sort: pick(filter, FILTERS)
  });
  res.json({ formResponses: result.formResponses });
}
