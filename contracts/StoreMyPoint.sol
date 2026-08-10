// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

/**
 * @title StoreMyPoint
 * @notice Minimal demo contract: each address stores a single number.
 * @dev The same source compiles for both EVM chains (BNB Smart Chain Testnet)
 *      and the Tron VM, so one file covers both deployments.
 */
contract StoreMyPoint {
    /// @notice Point stored per address. The public mapping generates the
    ///         read function `storedPoint(address) view returns (uint256)`.
    mapping(address => uint256) public storedPoint;

    event PointStored(address indexed user, uint256 point);

    /// @notice Store `point` for the caller, overwriting any previous value.
    function storeMyPoint(uint256 point) external {
        storedPoint[msg.sender] = point;
        emit PointStored(msg.sender, point);
    }
}
