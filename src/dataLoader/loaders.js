import DataLoader from "dataloader";
import { Company, User } from "../database/models.js";

const createCompanyLoader = () => new DataLoader(async (companyIds) => {
    const companies = await Company.find({ _id: { $in: companyIds } });
    return companyIds.map(id => companies.find(company => company._id.toString() === id.toString()) || null);
});

const createUserLoader = () => new DataLoader(async (userIds) => {
    const users = await User.find({ _id: { $in: userIds } });
    return userIds.map(id => users.find(user => user._id.toString() === id.toString()) || null);
});

export { createCompanyLoader, createUserLoader };
