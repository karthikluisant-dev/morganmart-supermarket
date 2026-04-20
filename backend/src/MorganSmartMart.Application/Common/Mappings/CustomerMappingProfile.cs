using AutoMapper;
using MorganSmartMart.Application.DTOs.Customers;
using MorganSmartMart.Domain.Entities;

namespace MorganSmartMart.Application.Common.Mappings;

public class CustomerMappingProfile : Profile
{
    public CustomerMappingProfile()
    {
        CreateMap<Customer, CustomerDto>();
        CreateMap<CreateCustomerDto, Customer>();
        CreateMap<UpdateCustomerDto, Customer>();

        CreateMap<LoyaltyTransaction, LoyaltyTransactionDto>();
    }
}
